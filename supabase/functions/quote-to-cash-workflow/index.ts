// Quote-to-Cash Workflow Automation
// Complete automated workflow from quote generation through procurement and tracking

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface WorkflowRequest {
  quote_id: string;
  action: "generate" | "approve" | "procure" | "track";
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

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const { quote_id, action }: WorkflowRequest = await req.json();

    if (!quote_id || !action) {
      throw new Error("quote_id and action are required");
    }

    let result;

    switch (action) {
      case "generate":
        result = await generateQuote(supabase, supabaseUrl, authHeader, quote_id);
        break;
      case "approve":
        result = await approveQuote(supabase, quote_id);
        break;
      case "procure":
        result = await procureQuote(supabase, supabaseUrl, authHeader, quote_id, user.id);
        break;
      case "track":
        result = await trackOrder(supabase, quote_id);
        break;
      default:
        throw new Error(`Invalid action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Workflow error:", error);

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
// STEP 1: GENERATE QUOTE WITH REAL-TIME PRICING
// ============================================================================

async function generateQuote(
  supabase: any,
  supabaseUrl: string,
  authHeader: string,
  quote_id: string
) {
  const { data: quote, error } = await supabase
    .from("quotes")
    .select("*")
    .eq("id", quote_id)
    .single();

  if (error || !quote) throw new Error("Quote not found");

  const products = quote.products || [];

  // Step 1: Get real-time pricing from distributor-pricing function
  let pricedProducts = products;
  try {
    const pricingResponse = await fetch(
      `${supabaseUrl}/functions/v1/distributor-pricing`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          products: products.map((p: any) => ({
            sku: p.sku || p.product_sku || "UNKNOWN",
            quantity: p.quantity || 1,
          })),
        }),
      }
    );

    const pricingData = await pricingResponse.json();

    if (pricingData.success && pricingData.best_prices) {
      // Merge pricing into products
      pricedProducts = products.map((product: any, index: number) => {
        const pricing = pricingData.best_prices[index];
        if (!pricing) return product;

        const nxtMargin = calculateNXTMargin(pricing.distributor_cost || pricing.unit_price * 0.85);

        return {
          ...product,
          unit_price: pricing.unit_price,
          distributor_cost: pricing.distributor_cost,
          msrp: pricing.msrp,
          nxt_margin_percentage: nxtMargin.percentage,
          nxt_margin_amount: nxtMargin.amount,
          best_distributor: pricing.best_distributor,
          total_price: pricing.unit_price * (product.quantity || 1),
        };
      });
    }
  } catch (pricingError) {
    console.error("Pricing fetch failed, using existing prices:", pricingError);
  }

  // Step 2: Trigger deal registration agent
  let dealRegResult = null;
  try {
    const dealRegResponse = await fetch(
      `${supabaseUrl}/functions/v1/deal-registration-agent`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          quote_id: quote_id,
          auto_submit: true,
        }),
      }
    );
    dealRegResult = await dealRegResponse.json();
  } catch (dealRegError) {
    console.error("Deal reg agent failed:", dealRegError);
  }

  // Step 3: Calculate totals
  const totalPrice = pricedProducts.reduce(
    (sum: number, p: any) => sum + (p.total_price || p.unit_price * (p.quantity || 1) || 0),
    0
  );
  const totalMargin = pricedProducts.reduce(
    (sum: number, p: any) => sum + ((p.nxt_margin_amount || 0) * (p.quantity || 1)),
    0
  );

  // Step 4: Update quote
  const stageHistory = quote.stage_history || [];
  stageHistory.push({
    stage: "received",
    timestamp: new Date().toISOString(),
    note: "Quote generated with real-time pricing",
  });

  await supabase
    .from("quotes")
    .update({
      products: pricedProducts,
      total_amount: totalPrice,
      stage: "received",
      stage_history: stageHistory,
    })
    .eq("id", quote_id);

  return {
    action: "generate",
    quote_id,
    total_price: totalPrice,
    nxt_margin: totalMargin,
    products_count: pricedProducts.length,
    deal_registrations: dealRegResult?.deal_registrations || [],
    status: "generated",
  };
}

// ============================================================================
// STEP 2: APPROVE QUOTE (CHECK DEAL REG STATUS)
// ============================================================================

async function approveQuote(supabase: any, quote_id: string) {
  // Check deal registration status
  const { data: dealRegs } = await supabase
    .from("deal_registrations")
    .select("*")
    .eq("quote_id", quote_id);

  const pendingDealRegs = (dealRegs || []).filter(
    (dr: any) => dr.status === "pending" || dr.status === "pending_approval"
  );

  if (pendingDealRegs.length > 0) {
    return {
      action: "approve",
      status: "pending_deal_reg",
      message: "Waiting for deal registration approvals",
      deal_registrations: (dealRegs || []).map((dr: any) => ({
        vendor: dr.vendor_name,
        status: dr.status,
        reference: dr.deal_reg_number || dr.deal_number,
      })),
    };
  }

  // Update quote stage
  const { data: quote } = await supabase
    .from("quotes")
    .select("stage_history")
    .eq("id", quote_id)
    .single();

  const stageHistory = quote?.stage_history || [];
  stageHistory.push({
    stage: "approval",
    timestamp: new Date().toISOString(),
    note: "Quote approved - ready for procurement",
  });

  await supabase
    .from("quotes")
    .update({
      stage: "approval",
      stage_history: stageHistory,
    })
    .eq("id", quote_id);

  return {
    action: "approve",
    status: "approved",
    quote_id,
    ready_for_procurement: true,
  };
}

// ============================================================================
// STEP 3: PROCURE (CREATE PURCHASE ORDERS)
// ============================================================================

async function procureQuote(
  supabase: any,
  supabaseUrl: string,
  authHeader: string,
  quote_id: string,
  user_id: string
) {
  const { data: quote, error } = await supabase
    .from("quotes")
    .select("*")
    .eq("id", quote_id)
    .single();

  if (error || !quote) throw new Error("Quote not found");

  const products = quote.products || [];

  // Group products by distributor/vendor
  const productsByVendor = groupProductsByVendor(products);
  const orders = [];

  for (const [vendor, vendorProducts] of Object.entries(productsByVendor)) {
    const totalAmount = (vendorProducts as any[]).reduce(
      (sum: number, p: any) => sum + ((p.unit_price || 0) * (p.quantity || 1)),
      0
    );

    // Generate PO number
    const poNumber = `PO-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Create purchase order
    const { data: po, error: poError } = await supabase
      .from("purchase_orders")
      .insert({
        po_number: poNumber,
        quote_id: quote_id,
        user_id: user_id,
        vendor: vendor,
        status: "pending_submission",
        total_amount: totalAmount,
        workflow_status: "pending",
        workflow_steps: [
          { step: "created", completed: true, timestamp: new Date().toISOString() },
          { step: "submitted", completed: false },
          { step: "confirmed", completed: false },
          { step: "shipped", completed: false },
          { step: "delivered", completed: false },
        ],
      })
      .select()
      .single();

    if (poError) {
      console.error(`Failed to create PO for ${vendor}:`, poError);
      continue;
    }

    // Create PO items
    for (const product of vendorProducts as any[]) {
      await supabase.from("purchase_order_items").insert({
        po_id: po.id,
        product_name: product.name || product.product_name || "Unknown Product",
        sku: product.sku || product.product_sku,
        vendor: vendor,
        quantity: product.quantity || 1,
        unit_price: product.unit_price || 0,
        total_price: (product.unit_price || 0) * (product.quantity || 1),
        specifications: product.specifications || null,
      });
    }

    orders.push({
      po_id: po.id,
      po_number: poNumber,
      vendor,
      total_amount: totalAmount,
      items_count: (vendorProducts as any[]).length,
      status: "pending_submission",
    });
  }

  // Update quote stage
  const stageHistory = quote.stage_history || [];
  stageHistory.push({
    stage: "procure",
    timestamp: new Date().toISOString(),
    note: `${orders.length} purchase order(s) created`,
  });

  await supabase
    .from("quotes")
    .update({
      stage: "procure",
      stage_history: stageHistory,
    })
    .eq("id", quote_id);

  return {
    action: "procure",
    status: "procured",
    quote_id,
    orders,
  };
}

// ============================================================================
// STEP 4: TRACK ORDERS
// ============================================================================

async function trackOrder(supabase: any, quote_id: string) {
  const { data: orders } = await supabase
    .from("purchase_orders")
    .select("*")
    .eq("quote_id", quote_id);

  if (!orders || orders.length === 0) {
    return {
      action: "track",
      quote_id,
      orders: [],
      message: "No purchase orders found for this quote",
    };
  }

  const trackingResults = [];

  for (const order of orders) {
    // Simulate tracking update based on time elapsed
    const createdAt = new Date(order.created_at);
    const hoursElapsed = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);

    let newStatus = order.status;
    let trackingNumber = order.tracking_number;
    let estimatedDelivery = order.estimated_delivery_date;

    // Simulate status progression
    if (hoursElapsed > 72 && order.status === "confirmed") {
      newStatus = "shipped";
      trackingNumber = trackingNumber || `TRK-${Math.random().toString(36).substr(2, 10).toUpperCase()}`;
      estimatedDelivery = estimatedDelivery || new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    } else if (hoursElapsed > 24 && order.status === "pending_submission") {
      newStatus = "confirmed";
    }

    if (newStatus !== order.status) {
      const workflowSteps = order.workflow_steps || [];
      const stepIndex = workflowSteps.findIndex((s: any) => s.step === newStatus);
      if (stepIndex >= 0) {
        workflowSteps[stepIndex].completed = true;
        workflowSteps[stepIndex].timestamp = new Date().toISOString();
      }

      await supabase
        .from("purchase_orders")
        .update({
          status: newStatus,
          tracking_number: trackingNumber,
          estimated_delivery_date: estimatedDelivery,
          workflow_status: newStatus,
          workflow_steps: workflowSteps,
          ...(newStatus === "confirmed" ? { confirmed_at: new Date().toISOString() } : {}),
          ...(newStatus === "shipped" ? { shipped_at: new Date().toISOString() } : {}),
        })
        .eq("id", order.id);
    }

    trackingResults.push({
      po_id: order.id,
      po_number: order.po_number,
      vendor: order.vendor,
      status: newStatus,
      tracking_number: trackingNumber,
      estimated_delivery: estimatedDelivery,
      total_amount: order.total_amount,
    });
  }

  return {
    action: "track",
    quote_id,
    orders: trackingResults,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function calculateNXTMargin(distributorCost: number) {
  const baseMarginPercentage = 0.15; // 15% base margin
  const marginAmount = distributorCost * baseMarginPercentage;

  return {
    percentage: baseMarginPercentage * 100,
    amount: marginAmount,
  };
}

function groupProductsByVendor(products: any[]) {
  return products.reduce((groups: Record<string, any[]>, product: any) => {
    const vendor = product.vendor || product.manufacturer || product.brand || "Unknown";
    if (!groups[vendor]) {
      groups[vendor] = [];
    }
    groups[vendor].push(product);
    return groups;
  }, {});
}
