// Deal Registration Automation Agent
// AI Agent that automatically submits and tracks deal registrations

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DealRegRequest {
  quote_id: string;
  auto_submit?: boolean;
}

// ============================================================================
// MAIN HANDLER
// ============================================================================

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const { quote_id, auto_submit = true }: DealRegRequest = await req.json();

    // Get quote details with user profile
    const { data: quote, error: quoteError } = await supabase
      .from("quotes")
      .select("*")
      .eq("id", quote_id)
      .single();

    if (quoteError || !quote) {
      throw new Error("Quote not found");
    }

    // Get user profile for customer info
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", quote.user_id)
      .single();

    // Identify vendors needing deal registration
    const vendorsNeedingDR = await identifyDealRegVendors(supabase, quote);

    const dealRegResults = [];

    for (const vendor of vendorsNeedingDR) {
      // Check if DR already exists for this quote + vendor
      const { data: existing } = await supabase
        .from("deal_registrations")
        .select("*")
        .eq("quote_id", quote_id)
        .eq("vendor_name", vendor.vendor_name)
        .maybeSingle();

      if (existing && existing.status !== "draft") {
        dealRegResults.push({
          vendor: vendor.vendor_name,
          status: "already_exists",
          deal_reg_id: existing.id,
        });
        continue;
      }

      // Build the deal registration payload
      const dealRegData = buildDealRegPayload(quote, vendor, profile);

      // Insert or update
      const upsertData = {
        ...dealRegData,
        quote_id: quote_id,
        user_id: quote.user_id,
        vendor_name: vendor.vendor_name,
        vendor: vendor.display_name,
        distributor_name: vendor.distributor_partners?.[0] || "ingram_micro",
        submitted_by: quote.user_id,
        status: auto_submit ? "pending" : "draft",
        auto_submitted: auto_submit,
        agent_id: user.id,
        submission_method: "api",
      };

      let dealReg;
      if (existing) {
        const { data, error } = await supabase
          .from("deal_registrations")
          .update(upsertData)
          .eq("id", existing.id)
          .select()
          .single();
        if (error) { console.error("Update failed:", error); continue; }
        dealReg = data;
      } else {
        const { data, error } = await supabase
          .from("deal_registrations")
          .insert(upsertData)
          .select()
          .single();
        if (error) { console.error("Insert failed:", error); continue; }
        dealReg = data;
      }

      // If auto-submit, call the existing deal-registration-submit function
      if (auto_submit && vendor.deal_reg_api_available) {
        try {
          const submitResponse = await fetch(
            `${supabaseUrl}/functions/v1/deal-registration-submit`,
            {
              method: "POST",
              headers: {
                Authorization: authHeader,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                action: "submit",
                quote_id: quote_id,
                vendor_name: vendor.vendor_name,
                distributor_name: vendor.distributor_partners?.[0] || "ingram_micro",
                customer_info: {
                  name: profile?.full_name || "Customer",
                  company: profile?.company_name || "Unknown Company",
                  email: profile?.email,
                },
                opportunity_value: quote.total_amount,
                expected_close_date: calculateExpectedCloseDate(),
                products: quote.products,
                project_description: generateProjectDescription(quote),
              }),
            }
          );

          const submissionResult = await submitResponse.json();

          if (submissionResult.success) {
            await supabase
              .from("deal_registrations")
              .update({
                status: "pending",
                submitted_at: new Date().toISOString(),
                submission_date: new Date().toISOString(),
                deal_reg_number: submissionResult.deal_reg_number,
                deal_number: submissionResult.deal_reg_number,
                vendor_reference: submissionResult.vendor_reference,
                approval_expected_date: submissionResult.expected_approval_date,
                protected_margin: submissionResult.protected_discount,
                metadata: submissionResult,
              })
              .eq("id", dealReg.id);

            dealRegResults.push({
              vendor: vendor.vendor_name,
              status: "submitted",
              deal_reg_id: dealReg.id,
              reference_number: submissionResult.deal_reg_number,
            });
          } else {
            throw new Error(submissionResult.error || "Submission failed");
          }
        } catch (error) {
          console.error("Auto-submission failed:", error);

          await supabase
            .from("deal_registrations")
            .update({
              status: "draft",
              vendor_notes: `Auto-submission failed: ${(error as Error).message}`,
              retry_count: (dealReg.retry_count || 0) + 1,
              last_retry_at: new Date().toISOString(),
            })
            .eq("id", dealReg.id);

          dealRegResults.push({
            vendor: vendor.vendor_name,
            status: "failed",
            error: (error as Error).message,
            deal_reg_id: dealReg.id,
          });
        }
      } else {
        dealRegResults.push({
          vendor: vendor.vendor_name,
          status: "draft_created",
          deal_reg_id: dealReg.id,
          note: auto_submit
            ? "Manual submission required - no API available for this vendor"
            : "Draft created for manual review",
        });
      }
    }

    // Update quote with deal registration status
    if (dealRegResults.length > 0) {
      await supabase
        .from("quotes")
        .update({
          deal_registration_status: dealRegResults.some(r => r.status === "submitted")
            ? "submitted"
            : "draft",
        })
        .eq("id", quote_id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        quote_id,
        deal_registrations: dealRegResults,
        vendors_processed: dealRegResults.length,
        auto_submitted: auto_submit,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Deal reg agent error:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function identifyDealRegVendors(supabase: any, quote: any) {
  // Extract unique vendors from quote products
  const products = quote.products || [];
  const vendorNames = [
    ...new Set(
      products
        .map((p: any) => p.vendor || p.manufacturer || p.brand)
        .filter(Boolean)
        .map((v: string) => v.toLowerCase())
    ),
  ];

  if (vendorNames.length === 0) return [];

  // Get vendor details from vendor_partners table
  const { data: vendors } = await supabase
    .from("vendor_partners")
    .select("*")
    .in("vendor_name", vendorNames)
    .eq("requires_deal_registration", true)
    .eq("is_active", true);

  return vendors || [];
}

function buildDealRegPayload(quote: any, vendor: any, profile: any) {
  return {
    customer_name: profile?.full_name || "Customer",
    customer_company: profile?.company_name || "Unknown Company",
    customer_email: profile?.email,
    opportunity_value: quote.total_amount,
    close_date: calculateExpectedCloseDate(),
    products: (quote.products || []).filter(
      (p: any) =>
        (p.vendor || p.manufacturer || p.brand || "").toLowerCase() ===
        vendor.vendor_name
    ),
    project_description: generateProjectDescription(quote),
  };
}

function calculateExpectedCloseDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return date.toISOString().split("T")[0];
}

function generateProjectDescription(quote: any): string {
  const products = quote.products || [];
  const productCount = products.length;
  const categories = [...new Set(products.map((p: any) => p.category).filter(Boolean))];
  const totalAmount = quote.total_amount || 0;

  return `Technology refresh project including ${productCount} items${
    categories.length > 0 ? ` across ${categories.join(", ")}` : ""
  }. Total project value: $${Number(totalAmount).toLocaleString()}.`;
}
