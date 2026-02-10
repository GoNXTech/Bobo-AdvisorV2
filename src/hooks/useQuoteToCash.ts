import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type WorkflowAction = 'generate' | 'approve' | 'procure' | 'track';

export function useQuoteToCash() {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  async function executeWorkflow(quoteId: string, action: WorkflowAction) {
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'quote-to-cash-workflow',
        {
          body: {
            quote_id: quoteId,
            action,
          },
        }
      );

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Workflow failed');

      return data;
    } catch (error: any) {
      console.error(`Workflow ${action} error:`, error);
      toast({
        title: "Workflow Error",
        description: error.message || `Failed to ${action} quote`,
        variant: "destructive",
      });
      return null;
    } finally {
      setIsProcessing(false);
    }
  }

  async function generateQuote(quoteId: string) {
    const result = await executeWorkflow(quoteId, 'generate');
    if (result) {
      toast({
        title: "Quote Generated",
        description: `Total: $${result.total_price?.toLocaleString()} | Margin: $${result.nxt_margin?.toLocaleString()}`,
      });
    }
    return result;
  }

  async function approveQuote(quoteId: string) {
    const result = await executeWorkflow(quoteId, 'approve');
    if (result) {
      if (result.status === 'pending_deal_reg') {
        toast({
          title: "Pending Deal Registrations",
          description: result.message,
        });
      } else {
        toast({
          title: "Quote Approved",
          description: "Ready for procurement",
        });
      }
    }
    return result;
  }

  async function procureQuote(quoteId: string) {
    const result = await executeWorkflow(quoteId, 'procure');
    if (result) {
      toast({
        title: "Procurement Started",
        description: `${result.orders?.length || 0} orders submitted to distributors`,
      });
    }
    return result;
  }

  async function trackOrder(quoteId: string) {
    const result = await executeWorkflow(quoteId, 'track');
    if (result) {
      toast({
        title: "Tracking Updated",
        description: `${result.orders?.length || 0} orders tracked`,
      });
    }
    return result;
  }

  return { generateQuote, approveQuote, procureQuote, trackOrder, isProcessing };
}
