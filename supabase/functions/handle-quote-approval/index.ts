import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");
    const action = url.searchParams.get("action");

    console.log("[HANDLE-APPROVAL] Token:", token, "Action:", action);

    if (!token || !action) {
      return new Response(generateErrorHtml("Missing required parameters"), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "text/html" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Find quote by approval token
    const { data: quote, error: findError } = await supabase
      .from("quotes")
      .select("*")
      .eq("approval_token", token)
      .single();

    if (findError || !quote) {
      console.error("[HANDLE-APPROVAL] Quote not found:", findError);
      return new Response(generateErrorHtml("Invalid or expired approval link"), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "text/html" },
      });
    }

    // Check if already processed
    if (quote.stage !== "approval") {
      return new Response(
        generateAlreadyProcessedHtml(quote.stage === "validated" ? "approved" : quote.stage),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "text/html" },
        }
      );
    }

    // Get IP and User Agent for audit
    const ipAddress = req.headers.get("x-forwarded-for") || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    if (action === "approve") {
      // APPROVE the quote
      const { error: updateError } = await supabase
        .from("quotes")
        .update({
          stage: "validated",
          approved_at: new Date().toISOString(),
          approved_by_email: quote.financial_approver_email,
        })
        .eq("id", quote.id);

      if (updateError) throw updateError;

      // Record in history
      await supabase.from("quote_approval_history").insert({
        quote_id: quote.id,
        action: "approved",
        actor_email: quote.financial_approver_email,
        actor_name: quote.financial_approver_name,
        notes: "Quote approved via email",
        ip_address: ipAddress,
        user_agent: userAgent,
      });

      console.log("[HANDLE-APPROVAL] Quote approved:", quote.id);

      return new Response(
        generateSuccessHtml(
          "Purchase Approved!",
          quote.quote_number,
          quote.total_amount,
          "The requester has been notified and can now proceed with submitting the purchase order."
        ),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "text/html" },
        }
      );

    } else if (action === "deny") {
      // DENY the quote - move back to evaluating
      const { error: updateError } = await supabase
        .from("quotes")
        .update({
          stage: "evaluating",
          denied_at: new Date().toISOString(),
          denial_reason: "Denied by financial approver",
          approval_token: null, // Invalidate token
        })
        .eq("id", quote.id);

      if (updateError) throw updateError;

      // Record in history
      await supabase.from("quote_approval_history").insert({
        quote_id: quote.id,
        action: "denied",
        actor_email: quote.financial_approver_email,
        actor_name: quote.financial_approver_name,
        notes: "Quote denied via email",
        ip_address: ipAddress,
        user_agent: userAgent,
      });

      console.log("[HANDLE-APPROVAL] Quote denied:", quote.id);

      return new Response(
        generateDeniedHtml(quote.quote_number, quote.total_amount),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "text/html" },
        }
      );
    }

    return new Response(generateErrorHtml("Invalid action"), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "text/html" },
    });

  } catch (error: any) {
    console.error("[HANDLE-APPROVAL] Error:", error);
    return new Response(generateErrorHtml("An error occurred processing your request"), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "text/html" },
    });
  }
});

function generateSuccessHtml(title: string, quoteNumber: string, amount: number, message: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F9FAFB; margin: 0; padding: 50px 20px; }
    .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); text-align: center; }
    .icon { font-size: 64px; margin-bottom: 20px; }
    h1 { color: #10B981; margin: 0 0 16px; font-size: 28px; }
    .quote-details { background: #F3F4F6; padding: 20px; border-radius: 12px; margin: 24px 0; }
    .quote-number { font-size: 14px; color: #6B7280; }
    .amount { font-size: 32px; font-weight: 700; color: #6366F1; margin: 8px 0; }
    p { color: #6B7280; line-height: 1.6; margin: 16px 0; }
    .close-note { font-size: 13px; color: #9CA3AF; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">✅</div>
    <h1>${title}</h1>
    <div class="quote-details">
      <div class="quote-number">Quote #${quoteNumber}</div>
      <div class="amount">$${amount.toLocaleString()}</div>
    </div>
    <p>${message}</p>
    <p class="close-note">You can close this window.</p>
  </div>
</body>
</html>`;
}

function generateDeniedHtml(quoteNumber: string, amount: number): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Purchase Denied</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F9FAFB; margin: 0; padding: 50px 20px; }
    .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); text-align: center; }
    .icon { font-size: 64px; margin-bottom: 20px; }
    h1 { color: #EF4444; margin: 0 0 16px; font-size: 28px; }
    .quote-details { background: #F3F4F6; padding: 20px; border-radius: 12px; margin: 24px 0; }
    .quote-number { font-size: 14px; color: #6B7280; }
    .amount { font-size: 32px; font-weight: 700; color: #6B7280; margin: 8px 0; text-decoration: line-through; }
    p { color: #6B7280; line-height: 1.6; margin: 16px 0; }
    .close-note { font-size: 13px; color: #9CA3AF; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">❌</div>
    <h1>Purchase Denied</h1>
    <div class="quote-details">
      <div class="quote-number">Quote #${quoteNumber}</div>
      <div class="amount">$${amount.toLocaleString()}</div>
    </div>
    <p>You have denied this purchase request. The requester has been notified of your decision.</p>
    <p class="close-note">You can close this window.</p>
  </div>
</body>
</html>`;
}

function generateErrorHtml(message: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Error</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F9FAFB; margin: 0; padding: 50px 20px; }
    .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); text-align: center; }
    .icon { font-size: 64px; margin-bottom: 20px; }
    h1 { color: #EF4444; margin: 0 0 16px; font-size: 24px; }
    p { color: #6B7280; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">⚠️</div>
    <h1>Error</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}

function generateAlreadyProcessedHtml(status: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Already Processed</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F9FAFB; margin: 0; padding: 50px 20px; }
    .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); text-align: center; }
    .icon { font-size: 64px; margin-bottom: 20px; }
    h1 { color: #F59E0B; margin: 0 0 16px; font-size: 24px; }
    p { color: #6B7280; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">ℹ️</div>
    <h1>Already Processed</h1>
    <p>This quote has already been ${status}.</p>
  </div>
</body>
</html>`;
}
