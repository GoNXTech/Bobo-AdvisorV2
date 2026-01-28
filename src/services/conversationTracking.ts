import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/types";

// Generate unique session ID
export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Get device type
export function getDeviceType(): "desktop" | "mobile" | "tablet" {
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

// Start a new conversation
export async function startConversation(userId: string, userProfile?: {
  company?: string;
  companySize?: string;
  industry?: string;
  role?: string;
}) {
  const sessionId = generateSessionId();

  const { data, error } = await supabase
    .from("bobo_conversations")
    .insert({
      user_id: userId,
      session_id: sessionId,
      started_at: new Date().toISOString(),
      total_messages: 0,
      user_messages: 0,
      bobo_messages: 0,
      user_company: userProfile?.company,
      user_company_size: userProfile?.companySize,
      user_industry: userProfile?.industry,
      user_role: userProfile?.role,
    })
    .select()
    .single();

  if (error) {
    console.error("Error starting conversation:", error);
    return null;
  }

  return data;
}

// Track a message
export async function trackMessage(
  conversationId: string,
  userId: string,
  role: "user" | "assistant" | "system",
  messageText: string,
  messageSequence: number,
  responseTimeMs?: number
) {
  try {
    const { data: message, error: messageError } = await supabase
      .from("bobo_messages")
      .insert({
        conversation_id: conversationId,
        user_id: userId,
        role,
        message_text: messageText,
        message_sequence: messageSequence,
        device_type: getDeviceType(),
        response_time_ms: responseTimeMs,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (messageError) throw messageError;

    // Update conversation counts - fetch current values first
    const { data: currentConvo } = await supabase
      .from("bobo_conversations")
      .select("user_messages, bobo_messages")
      .eq("id", conversationId)
      .single();

    const updateData: Record<string, string | number> = {
      total_messages: messageSequence,
      last_message_at: new Date().toISOString(),
    };

    if (role === "user") {
      updateData.user_messages = (currentConvo?.user_messages || 0) + 1;
    } else if (role === "assistant") {
      updateData.bobo_messages = (currentConvo?.bobo_messages || 0) + 1;
    }

    await supabase
      .from("bobo_conversations")
      .update(updateData)
      .eq("id", conversationId);

    // Analyze user messages in background
    if (role === "user" && message) {
      analyzeMessageBackground(message.id, messageText, userId, conversationId);
    }

    return message;
  } catch (error) {
    console.error("Error tracking message:", error);
    return null;
  }
}

// Update conversation outcome
export async function updateConversationOutcome(
  conversationId: string,
  outcome: "quote_generated" | "products_recommended" | "question_answered" | "no_resolution" | "abandoned" | "converted_to_purchase",
  relatedIds?: { quoteId?: string; businessCaseId?: string }
) {
  const updateData: Record<string, string> = {
    outcome,
    ended_at: new Date().toISOString(),
  };

  if (relatedIds?.quoteId) {
    updateData.quote_generated_id = relatedIds.quoteId;
  }
  if (relatedIds?.businessCaseId) {
    updateData.business_case_generated_id = relatedIds.businessCaseId;
  }

  await supabase
    .from("bobo_conversations")
    .update(updateData)
    .eq("id", conversationId);
}

// Background message analysis
async function analyzeMessageBackground(
  messageId: string,
  messageText: string,
  userId: string,
  conversationId: string
) {
  try {
    // Call the analysis edge function
    const { data, error } = await supabase.functions.invoke("analyze-message", {
      body: { messageId, messageText, userId, conversationId },
    });

    if (error) {
      console.error("Error analyzing message:", error);
    }
  } catch (error) {
    console.error("Error in message analysis:", error);
  }
}

// Track product interaction
export async function trackProductInteraction(
  userId: string,
  conversationId: string,
  messageId: string | null,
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
) {
  try {
    await supabase.from("bobo_product_interactions").insert({
      user_id: userId,
      conversation_id: conversationId,
      message_id: messageId,
      product_name: productName,
      product_category: additionalData?.category,
      product_vendor: additionalData?.vendor,
      product_sku: additionalData?.sku,
      interaction_type: interactionType,
      price_discussed: additionalData?.price,
      quantity_discussed: additionalData?.quantity,
      was_positive_sentiment: additionalData?.sentiment === "positive",
      was_added_to_quote: additionalData?.addedToQuote || false,
    });
  } catch (error) {
    console.error("Error tracking product interaction:", error);
  }
}

// Create marketing signal
export async function createMarketingSignal(
  userId: string,
  conversationId: string,
  signalType: string,
  signalStrength: number,
  signalDescription: string,
  urgencyLevel: "low" | "medium" | "high" | "critical",
  estimatedTimeline: string,
  extractedData?: Json
) {
  try {
    await supabase.from("marketing_opportunity_signals").insert({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: signalType,
      signal_strength: signalStrength,
      signal_description: signalDescription,
      urgency_level: urgencyLevel,
      estimated_timeline: estimatedTimeline,
      extracted_data: extractedData,
      expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(), // 90 days
    });
  } catch (error) {
    console.error("Error creating marketing signal:", error);
  }
}

// Update or create customer intelligence profile
export async function updateCustomerIntelligence(userId: string) {
  try {
    // Get conversation stats
    const { data: conversations } = await supabase
      .from("bobo_conversations")
      .select("*")
      .eq("user_id", userId);

    const { data: messages } = await supabase
      .from("bobo_messages")
      .select("*")
      .eq("user_id", userId)
      .eq("role", "user");

    const { data: quotes } = await supabase
      .from("quotes")
      .select("total_amount, purchased_at")
      .eq("user_id", userId);

    const totalConversations = conversations?.length || 0;
    const totalMessages = messages?.length || 0;

    // Calculate price sensitivity
    const priceMentions = messages?.filter(
      (m) => m.mentioned_price_range || m.mentioned_budget || m.shows_price_sensitivity
    ).length || 0;
    const priceSensitivity = Math.min(priceMentions / Math.max(totalMessages, 1), 1);

    // Calculate technical sophistication
    const technicalMessages = messages?.filter((m) => m.shows_technical_expertise).length || 0;
    const technicalScore = Math.min(technicalMessages / Math.max(totalMessages, 1), 1);

    // Calculate conversion rate
    const quotesWithPurchase = quotes?.filter((q) => q.purchased_at).length || 0;
    const conversionRate = totalConversations > 0 ? quotesWithPurchase / totalConversations : 0;

    // Calculate total revenue
    const totalRevenue = quotes?.filter((q) => q.purchased_at).reduce((sum, q) => sum + (q.total_amount || 0), 0) || 0;

    // Upsert profile
    await supabase.from("customer_intelligence_profiles").upsert(
      {
        user_id: userId,
        total_conversations: totalConversations,
        total_messages: totalMessages,
        average_messages_per_conversation: totalConversations > 0 ? totalMessages / totalConversations : 0,
        last_conversation_at: conversations?.[0]?.last_message_at,
        price_sensitivity_score: priceSensitivity,
        technical_sophistication_score: technicalScore,
        conversion_rate: conversionRate,
        total_quotes_generated: quotes?.length || 0,
        total_purchases: quotesWithPurchase,
        total_revenue: totalRevenue,
        profile_last_updated: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  } catch (error) {
    console.error("Error updating customer intelligence:", error);
  }
}
