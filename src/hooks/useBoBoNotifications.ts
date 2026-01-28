import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Json } from '@/integrations/supabase/types';

export interface BoBoSystemMessage {
  role: 'system';
  content: string;
  timestamp: string;
  metadata?: {
    type: string;
    [key: string]: string | number | boolean | undefined;
  };
}

export function useBoBoNotifications() {
  const createDealApprovalMessage = useCallback(
    (dealNumber: string, vendor: string, protectedMargin: number, rebatePercentage: number, quoteId?: string): BoBoSystemMessage => {
      let content = `🎉 **Great News! Deal Registration Approved!**\n\n`;
      content += `Your deal registration **${dealNumber}** for **${vendor}** has been approved by the vendor!\n\n`;
      content += `**Benefits Unlocked:**\n`;
      content += `• Protected Margin: **${protectedMargin}%**\n`;
      content += `• Rebate: **${rebatePercentage}%**\n\n`;
      
      if (quoteId) {
        content += `Your quote now has vendor-protected pricing locked in. You can proceed with requesting financial approval.\n\n`;
        content += `Would you like me to help you:\n`;
        content += `• Request financial approval for this quote\n`;
        content += `• Generate a business case to support the purchase\n`;
        content += `• Review the quote details`;
      }

      return {
        role: 'system',
        content,
        timestamp: new Date().toISOString(),
        metadata: {
          type: 'deal_approved',
          dealNumber,
          vendor,
          protectedMargin,
          rebatePercentage,
          quoteId,
        },
      };
    },
    []
  );

  const createDealRejectionMessage = useCallback(
    (dealNumber: string, vendor: string, rejectionReason: string): BoBoSystemMessage => {
      let content = `❌ **Deal Registration Update**\n\n`;
      content += `Unfortunately, your deal registration **${dealNumber}** for **${vendor}** was not approved.\n\n`;
      content += `**Reason:** ${rejectionReason}\n\n`;
      content += `This can happen due to:\n`;
      content += `• Existing partner conflict\n`;
      content += `• Duplicate registration\n`;
      content += `• Vendor policy requirements\n\n`;
      content += `You can still proceed with the quote, but the special margin protection won't apply. Would you like me to help explore alternative options?`;

      return {
        role: 'system',
        content,
        timestamp: new Date().toISOString(),
        metadata: {
          type: 'deal_rejected',
          dealNumber,
          vendor,
          rejectionReason,
        },
      };
    },
    []
  );

  const createQuoteApprovalMessage = useCallback(
    (quoteNumber: string, approverName: string, approverEmail: string): BoBoSystemMessage => {
      return {
        role: 'system',
        content: `✅ **Quote Approved!**\n\nQuote **${quoteNumber}** has been approved by **${approverName}** (${approverEmail}).\n\nYou can now proceed to submit the purchase order. Would you like me to help with the next steps?`,
        timestamp: new Date().toISOString(),
        metadata: {
          type: 'quote_approved',
          quoteNumber,
          approverName,
          approverEmail,
        },
      };
    },
    []
  );

  const injectSystemMessage = useCallback(
    async (conversationId: string, message: BoBoSystemMessage) => {
      if (!conversationId) return;

      try {
        // Get current conversation
        const { data: conversation, error: fetchError } = await supabase
          .from('conversations')
          .select('messages')
          .eq('id', conversationId)
          .single();

        if (fetchError || !conversation) {
          console.error('Error fetching conversation:', fetchError);
          return;
        }

        const currentMessages = (conversation.messages as BoBoSystemMessage[]) || [];
        const updatedMessages = [...currentMessages, message];

        // Update conversation with new message
        const { error: updateError } = await supabase
          .from('conversations')
          .update({
            messages: updatedMessages as unknown as Json,
            updated_at: new Date().toISOString(),
          })
          .eq('id', conversationId);

        if (updateError) {
          console.error('Error updating conversation:', updateError);
        }
      } catch (error) {
        console.error('Error injecting system message:', error);
      }
    },
    []
  );

  return {
    createDealApprovalMessage,
    createDealRejectionMessage,
    createQuoteApprovalMessage,
    injectSystemMessage,
  };
}
