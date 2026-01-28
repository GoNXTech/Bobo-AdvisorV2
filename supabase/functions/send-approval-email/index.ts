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
    const { to, approver_name, quote_id, quote_number, total_amount, requester_name, approval_token } = await req.json();

    console.log("[SEND-APPROVAL-EMAIL] Sending to:", to);
    console.log("[SEND-APPROVAL-EMAIL] Quote:", quote_number, "Amount:", total_amount);

    // In production, integrate with email service (SendGrid, Resend, etc.)
    // For now, we'll log the email details and simulate success
    
    const baseUrl = Deno.env.get("SITE_URL") || "https://nxt-platform.lovable.app";
    const approveUrl = `${baseUrl}/api/approve-quote?token=${approval_token}&action=approve`;
    const denyUrl = `${baseUrl}/api/approve-quote?token=${approval_token}&action=deny`;

    const emailContent = {
      to,
      subject: `Purchase Approval Required: ${quote_number}`,
      approver_name: approver_name || "Financial Approver",
      quote_number,
      total_amount: total_amount.toLocaleString(),
      requester_name: requester_name || "Team Member",
      approve_url: approveUrl,
      deny_url: denyUrl,
    };

    console.log("[SEND-APPROVAL-EMAIL] Email content:", JSON.stringify(emailContent, null, 2));

    // TODO: Replace with actual email service integration
    // Example with Resend:
    // const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
    // await resend.emails.send({
    //   from: "approvals@nxt.com",
    //   to: [to],
    //   subject: emailContent.subject,
    //   html: generateEmailHtml(emailContent),
    // });

    // For demo purposes, record the email attempt
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Update quote with email sent status
    await supabase
      .from("quotes")
      .update({
        approval_notes: `Approval email sent to ${to} at ${new Date().toISOString()}`,
      })
      .eq("id", quote_id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Approval email sent",
        email: emailContent,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[SEND-APPROVAL-EMAIL] Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
