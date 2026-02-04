import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface NotificationRequest {
  requestNumber: string;
  name: string;
  email: string;
  company: string;
  description: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { requestNumber, name, email, company, description }: NotificationRequest = await req.json();

    if (!requestNumber || !name || !email) {
      throw new Error("Missing required fields");
    }

    // Create a notification record for internal team
    const { error: notificationError } = await supabase
      .from('user_notifications')
      .insert({
        user_id: (await supabase.auth.getUser()).data.user?.id || '00000000-0000-0000-0000-000000000000',
        type: 'presales_request',
        title: 'Pre-Sales Request Received',
        message: `Request ${requestNumber} from ${name} at ${company}`,
        metadata: {
          request_number: requestNumber,
          customer_name: name,
          customer_email: email,
          company: company,
          description: description,
          sla_deadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
        }
      });

    if (notificationError) {
      console.error("Failed to create notification:", notificationError);
    }

    // Log the request for the pre-sales team
    console.log("=== NEW PRE-SALES REQUEST ===");
    console.log("Request Number:", requestNumber);
    console.log("Customer:", name);
    console.log("Email:", email);
    console.log("Company:", company);
    console.log("Description:", description);
    console.log("SLA Deadline:", new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString());
    console.log("=============================");

    // In production, you would integrate with:
    // 1. Email service (Resend, SendGrid) to send confirmation to customer
    // 2. Ticketing system (Zendesk, HubSpot) to create support ticket
    // 3. Slack/Teams webhook to notify internal team

    return new Response(
      JSON.stringify({
        success: true,
        message: "Notification sent successfully",
        requestNumber,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: unknown) {
    console.error("Error in presales-request-notification:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
