import { useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface DealRegistration {
  id: string;
  deal_number: string;
  vendor: string;
  status: string;
  protected_margin: number | null;
  rejection_reason: string | null;
  rebate_percentage: number | null;
}

export interface DealNotification {
  id: string;
  type: 'deal_approved' | 'deal_rejected';
  title: string;
  message: string;
  metadata: {
    dealId: string;
    dealNumber: string;
    quoteId?: string;
    vendor: string;
    protectedMargin?: number;
    rebatePercentage?: number;
    rejectionReason?: string;
  };
  read: boolean;
  created_at: string;
}

interface UseDealRegistrationNotificationsOptions {
  onNotification?: (notification: DealNotification) => void;
  enabled?: boolean;
}

export function useDealRegistrationNotifications({
  onNotification,
  enabled = true,
}: UseDealRegistrationNotificationsOptions = {}) {
  const { toast } = useToast();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const checkPendingDeals = useCallback(async () => {
    try {
      // Call the webhook to check and process pending deal registrations
      const { error } = await supabase.functions.invoke('deal-registration-webhook', {
        body: { action: 'check_pending' },
      });

      if (error) {
        console.error('Error checking pending deals:', error);
      }
    } catch (error) {
      console.error('Error invoking deal check:', error);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let mounted = true;

    const setupRealtimeSubscription = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !mounted) return;

      // Subscribe to user_notifications table for real-time updates
      channelRef.current = supabase
        .channel('deal-notifications')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'user_notifications',
            filter: `user_id=eq.${session.user.id}`,
          },
          (payload) => {
            const notification = payload.new as DealNotification;
            
            // Show toast for deal-related notifications
            if (notification.type === 'deal_approved' || notification.type === 'deal_rejected') {
              const isApproved = notification.type === 'deal_approved';
              
              toast({
                title: isApproved ? '🎉 Deal Approved!' : '❌ Deal Rejected',
                description: notification.message,
                variant: isApproved ? 'default' : 'destructive',
              });

              // Call the callback if provided
              if (onNotification) {
                onNotification(notification);
              }
            }
          }
        )
        .subscribe();

      // Also subscribe to deal_registrations table for direct status changes
      supabase
        .channel('deal-status-changes')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'deal_registrations',
            filter: `user_id=eq.${session.user.id}`,
          },
          (payload) => {
            const deal = payload.new as DealRegistration;
            const oldDeal = payload.old as DealRegistration;
            
            // Only notify on status change to approved or rejected
            if (deal.status !== oldDeal.status) {
              if (deal.status === 'approved') {
                toast({
                  title: '🎉 Deal Registration Approved!',
                  description: `Deal ${deal.deal_number} for ${deal.vendor} has been approved with ${deal.protected_margin}% protected margin.`,
                });
              } else if (deal.status === 'rejected') {
                toast({
                  title: '❌ Deal Registration Rejected',
                  description: `Deal ${deal.deal_number} for ${deal.vendor} was rejected: ${deal.rejection_reason || 'No reason provided'}`,
                  variant: 'destructive',
                });
              }
            }
          }
        )
        .subscribe();

      // Check for pending deals periodically (simulates Arrow webhook)
      const intervalId = setInterval(checkPendingDeals, 15000); // Every 15 seconds

      return () => {
        clearInterval(intervalId);
      };
    };

    setupRealtimeSubscription();

    return () => {
      mounted = false;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [enabled, toast, onNotification, checkPendingDeals]);

  // Manually trigger a check
  const triggerCheck = useCallback(async () => {
    await checkPendingDeals();
  }, [checkPendingDeals]);

  return { triggerCheck };
}
