import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  startConversation,
  trackMessage,
  updateConversationOutcome,
  trackProductInteraction,
  updateCustomerIntelligence,
} from "@/services/conversationTracking";

interface ConversationState {
  conversationId: string | null;
  sessionId: string | null;
  messageSequence: number;
  isTracking: boolean;
}

export function useConversationTracking() {
  const [state, setState] = useState<ConversationState>({
    conversationId: null,
    sessionId: null,
    messageSequence: 0,
    isTracking: false,
  });

  const [userId, setUserId] = useState<string | null>(null);

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUserId(session?.user?.id || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Initialize a new conversation
  const initializeConversation = useCallback(async () => {
    if (!userId) return null;

    // Get user profile for context
    const { data: profile } = await supabase
      .from("profiles")
      .select("company_name, company_size, industry, role")
      .eq("id", userId)
      .single();

    const conversation = await startConversation(userId, {
      company: profile?.company_name,
      companySize: profile?.company_size,
      industry: profile?.industry,
      role: profile?.role,
    });

    if (conversation) {
      setState({
        conversationId: conversation.id,
        sessionId: conversation.session_id,
        messageSequence: 0,
        isTracking: true,
      });
    }

    return conversation;
  }, [userId]);

  // Track a user message
  const trackUserMessage = useCallback(
    async (messageText: string) => {
      if (!userId || !state.conversationId) return null;

      const newSequence = state.messageSequence + 1;
      const message = await trackMessage(
        state.conversationId,
        userId,
        "user",
        messageText,
        newSequence
      );

      setState((prev) => ({
        ...prev,
        messageSequence: newSequence,
      }));

      return message;
    },
    [userId, state.conversationId, state.messageSequence]
  );

  // Track a BoBo response
  const trackBoBoResponse = useCallback(
    async (messageText: string, responseTimeMs?: number) => {
      if (!userId || !state.conversationId) return null;

      const newSequence = state.messageSequence + 1;
      const message = await trackMessage(
        state.conversationId,
        userId,
        "assistant",
        messageText,
        newSequence,
        responseTimeMs
      );

      setState((prev) => ({
        ...prev,
        messageSequence: newSequence,
      }));

      return message;
    },
    [userId, state.conversationId, state.messageSequence]
  );

  // Mark conversation outcome
  const markOutcome = useCallback(
    async (
      outcome: "quote_generated" | "products_recommended" | "question_answered" | "no_resolution" | "abandoned" | "converted_to_purchase",
      relatedIds?: { quoteId?: string; businessCaseId?: string }
    ) => {
      if (!state.conversationId) return;

      await updateConversationOutcome(state.conversationId, outcome, relatedIds);

      // Update customer intelligence after conversation ends
      if (userId) {
        updateCustomerIntelligence(userId);
      }
    },
    [state.conversationId, userId]
  );

  // Track product mention
  const trackProduct = useCallback(
    async (
      productName: string,
      interactionType: "mentioned_by_user" | "recommended_by_bobo" | "compared" | "quoted" | "purchased",
      additionalData?: {
        category?: string;
        vendor?: string;
        sku?: string;
        price?: number;
        quantity?: number;
        sentiment?: "positive" | "neutral" | "negative";
        addedToQuote?: boolean;
      }
    ) => {
      if (!userId || !state.conversationId) return;

      await trackProductInteraction(
        userId,
        state.conversationId,
        null,
        productName,
        interactionType,
        additionalData
      );
    },
    [userId, state.conversationId]
  );

  // End current conversation
  const endConversation = useCallback(
    async (outcome?: "no_resolution" | "abandoned") => {
      if (state.conversationId && outcome) {
        await markOutcome(outcome);
      }

      setState({
        conversationId: null,
        sessionId: null,
        messageSequence: 0,
        isTracking: false,
      });
    },
    [state.conversationId, markOutcome]
  );

  return {
    conversationId: state.conversationId,
    sessionId: state.sessionId,
    isTracking: state.isTracking,
    messageSequence: state.messageSequence,
    initializeConversation,
    trackUserMessage,
    trackBoBoResponse,
    markOutcome,
    trackProduct,
    endConversation,
  };
}
