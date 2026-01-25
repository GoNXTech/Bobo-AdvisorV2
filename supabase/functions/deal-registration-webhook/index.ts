// Edge function to simulate deal registration approval webhook from Arrow/vendors
// This can be called to simulate a deal being approved and will:
// 1. Update the deal_registration status
// 2. Update the related quote's deal_registration_status
// 3. Create a notification for the user

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface WebhookPayload {
  action: "approve" | "reject" | "check_pending";
  dealId?: string;
  dealNumber?: string;
  protectedMargin?: number;
  rebatePercentage?: number;
  rejectionReason?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Use service role key for webhook operations
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: WebhookPayload = await req.json();

    if (body.action === "check_pending") {
      // Check and auto-approve pending deal registrations that are older than simulated approval time
      const { data: pendingDeals, error } = await supabase
        .from("deal_registrations")
        .select("*")
        .eq("status", "pending")
        .lt("created_at", new Date(Date.now() - 10000).toISOString()); // 10 seconds old for demo

      if (error) throw error;

      const approvedDeals = [];
      
      for (const deal of pendingDeals || []) {
        // Simulate 90% approval rate
        const isApproved = Math.random() > 0.1;
        
        if (isApproved) {
          const protectedMargin = 8 + Math.floor(Math.random() * 5); // 8-12%
          const rebatePercentage = 2 + Math.floor(Math.random() * 3); // 2-4%

          // Update deal registration
          await supabase
            .from("deal_registrations")
            .update({
              status: "approved",
              approval_date: new Date().toISOString(),
              protected_margin: protectedMargin,
              rebate_percentage: rebatePercentage,
              updated_at: new Date().toISOString(),
            })
            .eq("id", deal.id);

          // Update related quote
          if (deal.quote_id) {
            await supabase
              .from("quotes")
              .update({
                deal_registration_status: "approved",
                updated_at: new Date().toISOString(),
              })
              .eq("id", deal.quote_id);
          }

          // Insert notification into conversations as a system message
          // This will be picked up by realtime subscription
          const notificationMessage = {
            role: "system",
            content: `🎉 **Deal Registration Approved!**\n\nGreat news! Your deal registration **${deal.deal_number}** for vendor **${deal.vendor}** has been approved!\n\n**Protected Margin:** ${protectedMargin}%\n**Rebate:** ${rebatePercentage}%\n\nYour quote now has vendor-protected pricing. You can proceed with requesting financial approval.`,
            timestamp: new Date().toISOString(),
            metadata: {
              type: "deal_approval",
              dealId: deal.id,
              dealNumber: deal.deal_number,
              quoteId: deal.quote_id,
              vendor: deal.vendor,
              protectedMargin,
              rebatePercentage,
            },
          };

          // Store notification for the user
          await supabase
            .from("user_notifications")
            .insert({
              user_id: deal.user_id,
              type: "deal_approved",
              title: "Deal Registration Approved",
              message: `Your deal ${deal.deal_number} for ${deal.vendor} has been approved with ${protectedMargin}% protected margin.`,
              metadata: {
                dealId: deal.id,
                dealNumber: deal.deal_number,
                quoteId: deal.quote_id,
                vendor: deal.vendor,
                protectedMargin,
                rebatePercentage,
              },
              read: false,
            })
            .single();

          approvedDeals.push({
            id: deal.id,
            dealNumber: deal.deal_number,
            vendor: deal.vendor,
            quoteId: deal.quote_id,
            protectedMargin,
            rebatePercentage,
          });
        } else {
          // Reject the deal
          await supabase
            .from("deal_registrations")
            .update({
              status: "rejected",
              rejection_reason: "Duplicate registration or existing partner conflict",
              updated_at: new Date().toISOString(),
            })
            .eq("id", deal.id);

          if (deal.quote_id) {
            await supabase
              .from("quotes")
              .update({
                deal_registration_status: "rejected",
                updated_at: new Date().toISOString(),
              })
              .eq("id", deal.quote_id);
          }
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          processedCount: pendingDeals?.length || 0,
          approvedDeals,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Manual approval/rejection
    if (!body.dealId && !body.dealNumber) {
      throw new Error("dealId or dealNumber is required");
    }

    // Find the deal
    let query = supabase.from("deal_registrations").select("*");
    if (body.dealId) {
      query = query.eq("id", body.dealId);
    } else if (body.dealNumber) {
      query = query.eq("deal_number", body.dealNumber);
    }

    const { data: deal, error: findError } = await query.single();
    if (findError || !deal) {
      throw new Error("Deal registration not found");
    }

    if (body.action === "approve") {
      const protectedMargin = body.protectedMargin || 8;
      const rebatePercentage = body.rebatePercentage || 3;

      // Update deal registration
      await supabase
        .from("deal_registrations")
        .update({
          status: "approved",
          approval_date: new Date().toISOString(),
          protected_margin: protectedMargin,
          rebate_percentage: rebatePercentage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", deal.id);

      // Update related quote
      if (deal.quote_id) {
        await supabase
          .from("quotes")
          .update({
            deal_registration_status: "approved",
            updated_at: new Date().toISOString(),
          })
          .eq("id", deal.quote_id);
      }

      // Store notification
      await supabase.from("user_notifications").insert({
        user_id: deal.user_id,
        type: "deal_approved",
        title: "Deal Registration Approved",
        message: `Your deal ${deal.deal_number} for ${deal.vendor} has been approved with ${protectedMargin}% protected margin.`,
        metadata: {
          dealId: deal.id,
          dealNumber: deal.deal_number,
          quoteId: deal.quote_id,
          vendor: deal.vendor,
          protectedMargin,
          rebatePercentage,
        },
        read: false,
      });

      return new Response(
        JSON.stringify({
          success: true,
          action: "approved",
          deal: {
            id: deal.id,
            dealNumber: deal.deal_number,
            vendor: deal.vendor,
            protectedMargin,
            rebatePercentage,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else if (body.action === "reject") {
      const rejectionReason = body.rejectionReason || "Deal registration rejected by vendor";

      await supabase
        .from("deal_registrations")
        .update({
          status: "rejected",
          rejection_reason: rejectionReason,
          updated_at: new Date().toISOString(),
        })
        .eq("id", deal.id);

      if (deal.quote_id) {
        await supabase
          .from("quotes")
          .update({
            deal_registration_status: "rejected",
            updated_at: new Date().toISOString(),
          })
          .eq("id", deal.quote_id);
      }

      // Store notification
      await supabase.from("user_notifications").insert({
        user_id: deal.user_id,
        type: "deal_rejected",
        title: "Deal Registration Rejected",
        message: `Your deal ${deal.deal_number} for ${deal.vendor} was rejected: ${rejectionReason}`,
        metadata: {
          dealId: deal.id,
          dealNumber: deal.deal_number,
          quoteId: deal.quote_id,
          vendor: deal.vendor,
          rejectionReason,
        },
        read: false,
      });

      return new Response(
        JSON.stringify({
          success: true,
          action: "rejected",
          deal: {
            id: deal.id,
            dealNumber: deal.deal_number,
            rejectionReason,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    throw new Error("Invalid action");
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
