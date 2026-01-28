// Edge function for AI-powered message analysis

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AnalysisResult {
  intent: string;
  confidence: number;
  products: string[];
  vendors: string[];
  priceRange: { min: number; max: number; currency: string } | null;
  quantity: number | null;
  budget: number | null;
  timeline: string | null;
  sentiment: string;
  sentimentScore: number;
  isPriceSensitive: boolean;
  showsUrgency: boolean;
  hasAuthority: boolean;
  isTechnical: boolean;
  mentionsCompetition: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messageId, messageText, userId, conversationId } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (!lovableApiKey) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(JSON.stringify({ error: "API key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Analyze with AI
    const analysisPrompt = `Analyze this customer message for a technology procurement platform. Extract structured data.

Message: "${messageText}"

Respond with ONLY valid JSON (no markdown, no code blocks):
{
  "intent": "product_inquiry|price_inquiry|comparison_request|technical_specification|budget_discussion|timeline_discussion|vendor_inquiry|general_question|follow_up|clarification",
  "confidence": 0.0-1.0,
  "products": ["product names mentioned"],
  "vendors": ["vendor names like Dell, HP, Lenovo, Apple, Microsoft"],
  "priceRange": {"min": number, "max": number, "currency": "USD"} or null,
  "quantity": number or null,
  "budget": number or null,
  "timeline": "string describing timeline" or null,
  "sentiment": "positive|neutral|negative|frustrated",
  "sentimentScore": -1.0 to 1.0,
  "isPriceSensitive": boolean,
  "showsUrgency": boolean,
  "hasAuthority": boolean,
  "isTechnical": boolean,
  "mentionsCompetition": boolean
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are a data extraction assistant. Return only valid JSON, no explanations." },
          { role: "user", content: analysisPrompt },
        ],
      }),
    });

    if (!response.ok) {
      console.error("AI analysis failed:", response.status);
      return new Response(JSON.stringify({ error: "AI analysis failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await response.json();
    const analysisText = aiData.choices?.[0]?.message?.content || "";

    // Parse JSON from response
    let analysis: AnalysisResult;
    try {
      // Try to extract JSON from the response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Use default values
      analysis = {
        intent: "general_question",
        confidence: 0.5,
        products: [],
        vendors: [],
        priceRange: null,
        quantity: null,
        budget: null,
        timeline: null,
        sentiment: "neutral",
        sentimentScore: 0,
        isPriceSensitive: false,
        showsUrgency: false,
        hasAuthority: false,
        isTechnical: false,
        mentionsCompetition: false,
      };
    }

    // Update the message with analysis
    await supabase
      .from("bobo_messages")
      .update({
        detected_intent: analysis.intent,
        confidence_score: analysis.confidence,
        mentioned_products: analysis.products.length > 0 ? analysis.products : null,
        mentioned_vendors: analysis.vendors.length > 0 ? analysis.vendors : null,
        mentioned_price_range: analysis.priceRange,
        mentioned_quantity: analysis.quantity,
        mentioned_budget: analysis.budget,
        mentioned_timeline: analysis.timeline,
        sentiment: analysis.sentiment,
        sentiment_score: analysis.sentimentScore,
        shows_price_sensitivity: analysis.isPriceSensitive,
        shows_urgency: analysis.showsUrgency,
        shows_decision_authority: analysis.hasAuthority,
        shows_technical_expertise: analysis.isTechnical,
        mentions_competition: analysis.mentionsCompetition,
      })
      .eq("id", messageId);

    // Update conversation flags
    const conversationUpdate: Record<string, boolean> = {};
    if (analysis.priceRange || analysis.budget || analysis.isPriceSensitive) {
      conversationUpdate.contained_pricing_questions = true;
    }
    if (analysis.isTechnical) {
      conversationUpdate.contained_technical_questions = true;
    }
    if (analysis.budget) {
      conversationUpdate.contained_budget_constraints = true;
    }
    if (analysis.mentionsCompetition) {
      conversationUpdate.contained_competitor_mentions = true;
    }
    if (analysis.showsUrgency) {
      conversationUpdate.contained_urgency_signals = true;
    }

    if (Object.keys(conversationUpdate).length > 0) {
      await supabase
        .from("bobo_conversations")
        .update(conversationUpdate)
        .eq("id", conversationId);
    }

    // Detect and create marketing signals
    await detectMarketingSignals(supabase, analysis, messageText, userId, conversationId);

    // Track product interactions
    for (const product of analysis.products) {
      await supabase.from("bobo_product_interactions").insert({
        user_id: userId,
        conversation_id: conversationId,
        message_id: messageId,
        product_name: product,
        product_vendor: analysis.vendors[0] || null,
        interaction_type: "mentioned_by_user",
        was_positive_sentiment: analysis.sentiment === "positive",
      });
    }

    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in analyze-message:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

interface MarketingSignal {
  user_id: string;
  conversation_id: string;
  signal_type: string;
  signal_strength: number;
  signal_description: string;
  urgency_level: string;
  estimated_timeline: string;
  extracted_data?: Record<string, unknown>;
}

interface SupabaseClient {
  from: (table: string) => {
    insert: (data: MarketingSignal[]) => Promise<{ error: Error | null }>;
  };
}

async function detectMarketingSignals(
  supabase: SupabaseClient,
  analysis: AnalysisResult,
  messageText: string,
  userId: string,
  conversationId: string
) {
  const text = messageText.toLowerCase();
  const signals: MarketingSignal[] = [];

  // Laptop refresh signals
  if (
    (text.includes("laptop") || text.includes("notebook")) &&
    (text.includes("refresh") || text.includes("replace") || text.includes("upgrade") || text.includes("new"))
  ) {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "laptop_refresh_opportunity",
      signal_strength: 0.8,
      signal_description: "User discussing laptop refresh/replacement",
      urgency_level: analysis.showsUrgency ? "high" : "medium",
      estimated_timeline: analysis.showsUrgency ? "immediate" : "30 days",
      extracted_data: { quantity: analysis.quantity, budget: analysis.budget },
    });
  }

  // Server upgrade signals
  if (
    (text.includes("server") || text.includes("infrastructure") || text.includes("data center")) &&
    (text.includes("upgrade") || text.includes("expand") || text.includes("add") || text.includes("capacity"))
  ) {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "server_upgrade_opportunity",
      signal_strength: 0.85,
      signal_description: "User discussing server infrastructure upgrades",
      urgency_level: "medium",
      estimated_timeline: "90 days",
      extracted_data: { budget: analysis.budget },
    });
  }

  // Security solution interest
  if (
    text.includes("security") ||
    text.includes("endpoint protection") ||
    text.includes("antivirus") ||
    text.includes("compliance") ||
    text.includes("breach") ||
    text.includes("ransomware")
  ) {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "security_solution_interest",
      signal_strength: 0.75,
      signal_description: "User inquiring about security solutions",
      urgency_level: text.includes("breach") || text.includes("ransomware") ? "critical" : "medium",
      estimated_timeline: text.includes("breach") ? "immediate" : "30 days",
    });
  }

  // Cloud migration
  if (text.includes("cloud") && (text.includes("migrate") || text.includes("move") || text.includes("transition"))) {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "cloud_migration_planning",
      signal_strength: 0.7,
      signal_description: "User planning cloud migration",
      urgency_level: "low",
      estimated_timeline: "next quarter",
    });
  }

  // Competitor dissatisfaction
  if (analysis.mentionsCompetition && analysis.sentiment === "negative") {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "competitor_dissatisfaction",
      signal_strength: 0.9,
      signal_description: "User expressing dissatisfaction with current vendor",
      urgency_level: "high",
      estimated_timeline: "immediate",
    });
  }

  // Budget discussion
  if (
    text.includes("budget") ||
    text.includes("fiscal year") ||
    text.includes("q1") ||
    text.includes("q2") ||
    text.includes("q3") ||
    text.includes("q4")
  ) {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "budget_season_discussion",
      signal_strength: 0.65,
      signal_description: "User discussing budget planning",
      urgency_level: "medium",
      estimated_timeline: "90 days",
      extracted_data: { budget: analysis.budget },
    });
  }

  // Expansion plans
  if (
    text.includes("hiring") ||
    text.includes("expanding") ||
    text.includes("new office") ||
    text.includes("growing")
  ) {
    signals.push({
      user_id: userId,
      conversation_id: conversationId,
      signal_type: "expansion_plans",
      signal_strength: 0.7,
      signal_description: "User discussing company expansion",
      urgency_level: "medium",
      estimated_timeline: "90 days",
    });
  }

  // Insert all signals
  if (signals.length > 0) {
    await supabase.from("marketing_opportunity_signals").insert(signals);
  }
}
