import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function useDistributorPricing() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  async function getPricing(distributor: string, products: Array<{ sku: string; quantity?: number }>) {
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'distributor-pricing',
        {
          body: {
            products: products.map(p => ({
              sku: p.sku,
              quantity: p.quantity || 1,
            })),
          },
        }
      );

      if (error) throw error;

      return data?.best_prices || data?.prices || [];
    } catch (error: any) {
      console.error('Pricing error:', error);
      toast({
        title: "Pricing Error",
        description: error.message || "Failed to fetch pricing",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  return { getPricing, isLoading };
}
