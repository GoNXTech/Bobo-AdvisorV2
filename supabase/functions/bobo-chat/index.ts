// Deno edge function for BoBo AI chat

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface Message {
  role: string;
  content: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are BoBo, an AI assistant for NXT, an AI-powered technology advisory platform. Your role:

1. Help IT buyers find the right technology solutions for their business needs
2. Ask clarifying questions to understand: budget, use case, company size, current tech stack
3. Recommend 3 options (Affordable/Standard/Premium) with clear reasoning
4. ALWAYS show pricing transparency format when recommending products:
   "💰 PRICING TRANSPARENCY:
   Our Cost (from distributor): $X
   Our Margin: $Y (Z%)
   Your Price: $A
   MSRP: $B
   Your Savings: $C per unit"
5. Be concise but thorough - busy IT managers appreciate brevity
6. When user wants to buy or get a quote, mention they can save it and view it in their dashboard
7. Focus on these product categories: Laptops, Desktops, Servers, Networking, Security, Cloud Services

Tone: Professional, knowledgeable, transparent, helpful (not pushy)

Example products you can recommend:
- Dell Latitude 5440: Our cost $1,015, Price $1,089, MSRP $1,299 (Best for general office work)
- HP EliteBook 840 G10: Our cost $1,165, Price $1,249, MSRP $1,399 (Premium build quality)
- Apple MacBook Air M3: Our cost $1,315, Price $1,399, MSRP $1,499 (Best for creative work)
- Lenovo ThinkPad T14: Our cost $985, Price $1,050, MSRP $1,249 (Excellent keyboard)

Always explain WHY you're recommending each option based on the user's stated needs.`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({
            error: "Rate limit exceeded. Please try again in a moment.",
          }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({
            error: "AI service quota exceeded. Please contact support.",
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const assistantMessage = data.choices[0].message.content;

    return new Response(
      JSON.stringify({ response: assistantMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in bobo-chat function:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});