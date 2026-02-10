import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function useDealRegistration() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  async function submitDealRegistrations(quoteId: string) {
    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'deal-registration-agent',
        {
          body: {
            quote_id: quoteId,
            auto_submit: true,
          },
        }
      );

      if (error) throw error;

      const registrations = data?.deal_registrations || [];
      const successful = registrations.filter(
        (dr: any) => dr.status === 'submitted' || dr.status === 'pending_approval'
      ).length;

      toast({
        title: "Deal Registrations Submitted",
        description: `${successful} of ${registrations.length} submitted successfully`,
      });

      return data;
    } catch (error: any) {
      console.error('Deal reg error:', error);
      toast({
        title: "Submission Error",
        description: error.message || "Failed to submit deal registrations",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function checkDealRegStatus(quoteId: string) {
    const { data } = await supabase
      .from('deal_registrations')
      .select('*')
      .eq('quote_id', quoteId);

    return data || [];
  }

  return { submitDealRegistrations, checkDealRegStatus, isSubmitting };
}
