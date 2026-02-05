import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface QuoteConversationLink {
  conversation_id: string;
  generated_at: string;
  user_continued: boolean;
}

export function useQuoteConversation() {
  const [loading, setLoading] = useState(false);

  // Get conversation link for a quote
  const getConversationLink = useCallback(async (quoteId: string): Promise<QuoteConversationLink | null> => {
    try {
      const { data, error } = await supabase
        .from('quote_conversation_links')
        .select('conversation_id, generated_at, user_continued')
        .eq('quote_id', quoteId)
        .maybeSingle();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching conversation link:', error);
      return null;
    }
  }, []);

  // Check if quote has a linked conversation (via conversation_id on quote)
  const getQuoteConversation = useCallback(async (quoteId: string): Promise<string | null> => {
    try {
      // First check quote_conversation_links table
      const link = await getConversationLink(quoteId);
      if (link?.conversation_id) {
        return link.conversation_id;
      }

      // Fallback: check if quote has conversation_id directly
      const { data: quote, error } = await supabase
        .from('quotes')
        .select('conversation_id')
        .eq('id', quoteId)
        .single();

      if (error) throw error;
      return quote?.conversation_id || null;
    } catch (error) {
      console.error('Error checking quote conversation:', error);
      return null;
    }
  }, [getConversationLink]);

  // Create a link between quote and conversation
  const linkQuoteToConversation = useCallback(async (quoteId: string, conversationId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('quote_conversation_links')
        .upsert({
          quote_id: quoteId,
          conversation_id: conversationId,
          generated_at: new Date().toISOString(),
        }, {
          onConflict: 'quote_id,conversation_id'
        });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error linking quote to conversation:', error);
      return false;
    }
  }, []);

  // Mark that user continued conversation from a quote
  const markConversationContinued = useCallback(async (quoteId: string): Promise<boolean> => {
    setLoading(true);
    try {
      // Update the link record
      const { error } = await supabase
        .from('quote_conversation_links')
        .update({
          user_continued: true,
          continued_at: new Date().toISOString(),
        })
        .eq('quote_id', quoteId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error marking conversation continued:', error);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get conversation messages for context
  const getConversationMessages = useCallback(async (conversationId: string) => {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('messages, project_id')
        .eq('id', conversationId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching conversation messages:', error);
      return null;
    }
  }, []);

  return {
    loading,
    getConversationLink,
    getQuoteConversation,
    linkQuoteToConversation,
    markConversationContinued,
    getConversationMessages,
  };
}
