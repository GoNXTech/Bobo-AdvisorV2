import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BusinessCaseInput {
  caseName: string;
  problem: string;
  solution: string;
  totalInvestment: number;
  annualSavings: number;
  roiPercentage: number;
  paybackPeriodMonths: number;
  implementationTime?: string;
  targetAudience?: string;
  urgency?: string;
  risks?: string;
  expectedBenefits?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const input: BusinessCaseInput = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const threeYearValue = input.annualSavings * 3 - input.totalInvestment;
    const fiveYearValue = input.annualSavings * 5 - input.totalInvestment;

    const prompt = `You are a professional business case writer for enterprise IT procurement. Generate a compelling, executive-level business case document based on the following information:

INPUTS:
- Case Name: ${input.caseName}
- Problem Statement: ${input.problem}
- Proposed Solution: ${input.solution}
- Total Investment: $${input.totalInvestment.toLocaleString()}
- Annual Savings: $${input.annualSavings.toLocaleString()}
- ROI Percentage: ${input.roiPercentage.toFixed(1)}%
- Payback Period: ${input.paybackPeriodMonths.toFixed(1)} months
- Implementation Timeline: ${input.implementationTime || 'To be determined'}
- Target Audience: ${input.targetAudience || 'Executive leadership'}
- Urgency: ${input.urgency || 'Medium'}
- Key Risks: ${input.risks || 'Standard implementation risks'}
- Expected Benefits: ${input.expectedBenefits || 'Cost savings and efficiency gains'}

Generate a professional business case document with these EXACT sections. Each section must be substantial and persuasive:

1. EXECUTIVE SUMMARY
Write 2-3 compelling paragraphs that:
- Hook the reader with the business opportunity
- Summarize the financial impact (ROI, payback, savings)
- End with a clear recommendation

2. CURRENT SITUATION
Write 2-3 paragraphs that:
- Describe the problem/opportunity in vivid detail
- Explain the business impact of the status quo
- Quantify current costs, inefficiencies, or risks

3. PROPOSED SOLUTION
Write 2-3 paragraphs that:
- Detail the recommended approach
- Explain how it addresses each aspect of the problem
- Describe the implementation approach and timeline

4. FINANCIAL ANALYSIS
Present this as a formatted overview with these exact metrics:
- Total Investment Required: $${input.totalInvestment.toLocaleString()}
- Annual Cost Savings: $${input.annualSavings.toLocaleString()}
- Return on Investment (ROI): ${input.roiPercentage.toFixed(1)}%
- Payback Period: ${input.paybackPeriodMonths.toFixed(1)} months
- 3-Year Net Value: $${threeYearValue.toLocaleString()}
- 5-Year Net Value: $${fiveYearValue.toLocaleString()}

5. BUSINESS BENEFITS
List specific benefits in categories:
- Strategic advantages (3-4 bullet points)
- Operational improvements (3-4 bullet points)
- Risk reduction (2-3 bullet points)

6. IMPLEMENTATION APPROACH
Outline:
- High-level phases with timeline
- Key milestones
- Resource requirements
- Success criteria

7. RISKS AND MITIGATION
List 3-5 potential risks with specific mitigation strategies for each.

8. RECOMMENDATION
Write 1-2 decisive paragraphs with:
- Clear approval recommendation
- Urgency rationale
- Immediate next steps

IMPORTANT: Return the content as a JSON object with this structure:
{
  "executiveSummary": "full text for executive summary section",
  "currentSituation": "full text for current situation section",
  "proposedSolution": "full text for proposed solution section",
  "financialAnalysis": "formatted financial overview text",
  "businessBenefits": "full text with bullet points for benefits",
  "implementationApproach": "full text for implementation section",
  "risksAndMitigation": "full text for risks section",
  "recommendation": "full text for recommendation section"
}

Make the content persuasive, professional, and ready for C-level review. Use business language appropriate for executive decision-making.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { 
            role: "system", 
            content: "You are an expert business case writer. Always respond with valid JSON only, no markdown formatting or code blocks." 
          },
          { role: "user", content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Failed to generate business case");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No content returned from AI");
    }

    // Parse the JSON response from AI
    let generatedContent;
    try {
      // Clean the content - remove markdown code blocks if present
      let cleanContent = content.trim();
      if (cleanContent.startsWith("```json")) {
        cleanContent = cleanContent.slice(7);
      }
      if (cleanContent.startsWith("```")) {
        cleanContent = cleanContent.slice(3);
      }
      if (cleanContent.endsWith("```")) {
        cleanContent = cleanContent.slice(0, -3);
      }
      generatedContent = JSON.parse(cleanContent.trim());
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", content);
      // Fallback: return raw content wrapped
      generatedContent = {
        executiveSummary: content,
        currentSituation: "",
        proposedSolution: "",
        financialAnalysis: "",
        businessBenefits: "",
        implementationApproach: "",
        risksAndMitigation: "",
        recommendation: ""
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        content: generatedContent,
        metadata: {
          caseName: input.caseName,
          roiPercentage: input.roiPercentage,
          paybackPeriodMonths: input.paybackPeriodMonths,
          totalInvestment: input.totalInvestment,
          annualSavings: input.annualSavings,
          generatedAt: new Date().toISOString()
        }
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error generating business case:", error);
    const message = error instanceof Error ? error.message : "Failed to generate business case";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
