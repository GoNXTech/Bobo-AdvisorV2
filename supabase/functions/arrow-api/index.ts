// Edge function for Arrow Electronics API integration
// Handles inventory checks, pricing, deal registration, and PO submission

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InventoryRequest {
  action: "check_inventory";
  sku: string;
  quantity: number;
}

interface PricingRequest {
  action: "get_pricing";
  sku: string;
  quantity: number;
}

interface DealRegistrationRequest {
  action: "submit_deal";
  quoteId: string;
  vendor: string;
  customerName: string;
  opportunityValue: number;
  closeDate: string;
  products: Array<{
    sku: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
}

interface SubmitPORequest {
  action: "submit_po";
  quoteId: string;
  poNumber: string;
  shippingAddress?: object;
  billingAddress?: object;
}

interface WorkflowRequest {
  action: "execute_workflow";
  quoteId: string;
}

type ApiRequest = InventoryRequest | PricingRequest | DealRegistrationRequest | SubmitPORequest | WorkflowRequest;

// Mock product database with SKUs
const productDatabase: Record<string, {
  name: string;
  vendor: string;
  cost: number;
  msrp: number;
  inStock: boolean;
  available: number;
  leadTimeDays: number;
}> = {
  "DELL-LAT-5440": {
    name: "Dell Latitude 5440",
    vendor: "Dell",
    cost: 1015,
    msrp: 1299,
    inStock: true,
    available: 150,
    leadTimeDays: 3,
  },
  "HP-EB-840-G10": {
    name: "HP EliteBook 840 G10",
    vendor: "HP",
    cost: 1165,
    msrp: 1399,
    inStock: true,
    available: 75,
    leadTimeDays: 5,
  },
  "LEN-TP-T14": {
    name: "Lenovo ThinkPad T14",
    vendor: "Lenovo",
    cost: 985,
    msrp: 1249,
    inStock: true,
    available: 200,
    leadTimeDays: 2,
  },
  "APPLE-MBA-M3": {
    name: "Apple MacBook Air M3",
    vendor: "Apple",
    cost: 1315,
    msrp: 1499,
    inStock: true,
    available: 50,
    leadTimeDays: 7,
  },
  "MS-DEF-BUS": {
    name: "Microsoft Defender for Business",
    vendor: "Microsoft",
    cost: 2.5,
    msrp: 3.5,
    inStock: true,
    available: 9999,
    leadTimeDays: 0,
  },
  "CS-FALCON-PRO": {
    name: "CrowdStrike Falcon Pro",
    vendor: "CrowdStrike",
    cost: 8,
    msrp: 12,
    inStock: true,
    available: 9999,
    leadTimeDays: 0,
  },
};

// Simulate inventory check
function checkInventory(sku: string, quantity: number) {
  const product = productDatabase[sku];
  
  if (!product) {
    // Generate mock data for unknown SKUs
    return {
      sku,
      inStock: Math.random() > 0.2,
      available: Math.floor(Math.random() * 100) + 10,
      leadTimeDays: Math.floor(Math.random() * 10) + 1,
      lastUpdated: new Date().toISOString(),
    };
  }

  return {
    sku,
    inStock: product.inStock && product.available >= quantity,
    available: product.available,
    leadTimeDays: product.leadTimeDays,
    vendor: product.vendor,
    lastUpdated: new Date().toISOString(),
  };
}

// Simulate pricing calculation
function getPricing(sku: string, quantity: number) {
  const product = productDatabase[sku];
  
  // Calculate volume discount
  let discountPercent = 0;
  if (quantity >= 100) discountPercent = 15;
  else if (quantity >= 50) discountPercent = 10;
  else if (quantity >= 25) discountPercent = 7;
  else if (quantity >= 10) discountPercent = 5;

  if (!product) {
    // Generate mock pricing for unknown SKUs
    const baseCost = Math.floor(Math.random() * 1000) + 200;
    const unitPrice = baseCost * 1.08; // 8% margin
    const discountedPrice = unitPrice * (1 - discountPercent / 100);
    
    return {
      sku,
      quantity,
      unitCost: baseCost,
      unitPrice: Math.round(discountedPrice * 100) / 100,
      totalPrice: Math.round(discountedPrice * quantity * 100) / 100,
      msrp: Math.round(baseCost * 1.28 * 100) / 100,
      margin: 8,
      volumeDiscount: discountPercent,
      currency: "USD",
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  const unitPrice = product.cost * 1.08; // 8% margin
  const discountedPrice = unitPrice * (1 - discountPercent / 100);

  return {
    sku,
    quantity,
    unitCost: product.cost,
    unitPrice: Math.round(discountedPrice * 100) / 100,
    totalPrice: Math.round(discountedPrice * quantity * 100) / 100,
    msrp: product.msrp,
    margin: 8,
    volumeDiscount: discountPercent,
    savings: Math.round((product.msrp - discountedPrice) * quantity * 100) / 100,
    currency: "USD",
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

// Simulate deal registration submission
function submitDealRegistration(data: DealRegistrationRequest) {
  const dealId = `ARW-DEAL-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  const vendorRef = `${data.vendor.toUpperCase()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
  
  // Simulate 90% approval rate
  const willApprove = Math.random() > 0.1;
  
  return {
    success: true,
    dealId,
    arrowReference: `ARW-${dealId}`,
    vendorReference: vendorRef,
    status: "pending",
    message: `Deal registration submitted to ${data.vendor}`,
    expectedApprovalDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    protectedMargin: willApprove ? 8 : undefined,
    rebatePercentage: willApprove ? 3 : undefined,
    nextSteps: [
      "Deal registration is being reviewed by the vendor",
      "Expected response within 48 hours",
      "You will be notified when the deal is approved or rejected",
    ],
  };
}

// Simulate deal status check
function checkDealStatus(dealId: string) {
  // Simulate status progression
  const random = Math.random();
  
  if (random > 0.7) {
    return {
      dealId,
      status: "approved",
      approvalDate: new Date().toISOString(),
      protectedMargin: 8,
      rebatePercentage: 3,
      message: "Deal registration approved by vendor",
    };
  } else if (random > 0.1) {
    return {
      dealId,
      status: "pending",
      message: "Deal registration is still under review",
      expectedApprovalDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
  } else {
    return {
      dealId,
      status: "rejected",
      rejectionReason: "Duplicate deal registration or existing partner conflict",
      message: "Deal registration was rejected",
    };
  }
}

interface POItem {
  sku?: string;
  name?: string;
  quantity?: number;
  price?: number;
}

// Simulate PO submission to Arrow
function submitPurchaseOrder(poNumber: string, items: POItem[]) {
  const arrowOrderId = `ARW-ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  const confirmationNumber = `CONF-${Math.random().toString(36).substr(2, 10).toUpperCase()}`;
  
  return {
    success: true,
    orderId: arrowOrderId,
    confirmationNumber,
    customerPO: poNumber,
    status: "confirmed",
    estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    message: "Purchase order accepted by Arrow Electronics",
    trackingUrl: `https://track.arrow.com/${arrowOrderId}`,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const body: ApiRequest = await req.json();

    switch (body.action) {
      case "check_inventory": {
        const result = checkInventory(body.sku, body.quantity);
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_pricing": {
        const result = getPricing(body.sku, body.quantity);
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "submit_deal": {
        const result = submitDealRegistration(body);
        
        // Save deal registration to database
        const { error: insertError } = await supabase
          .from("deal_registrations")
          .insert({
            user_id: user.id,
            quote_id: body.quoteId,
            vendor: body.vendor,
            deal_number: result.dealId,
            status: result.status,
            customer_name: body.customerName,
            opportunity_value: body.opportunityValue,
            close_date: body.closeDate,
            arrow_reference: result.arrowReference,
            vendor_reference: result.vendorReference,
            approval_expected_date: result.expectedApprovalDate,
            metadata: result,
          });

        if (insertError) {
          console.error("Error saving deal registration:", insertError);
        }

        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "submit_po": {
        // Get quote details
        const { data: quote, error: quoteError } = await supabase
          .from("quotes")
          .select("*, products")
          .eq("id", body.quoteId)
          .single();

        if (quoteError || !quote) {
          throw new Error("Quote not found");
        }

        const result = submitPurchaseOrder(body.poNumber, quote.products || []);
        
        // Update purchase order with Arrow response
        const { error: updateError } = await supabase
          .from("purchase_orders")
          .update({
            arrow_order_id: result.orderId,
            arrow_confirmation: result.confirmationNumber,
            status: "submitted",
            workflow_status: "submitted",
            estimated_delivery_date: result.estimatedDelivery,
          })
          .eq("po_number", body.poNumber);

        if (updateError) {
          console.error("Error updating PO:", updateError);
        }

        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "execute_workflow": {
        // Execute complete procurement workflow
        const workflowResult = await executeProcurementWorkflow(supabase, user.id, body.quoteId);
        
        return new Response(JSON.stringify(workflowResult), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        throw new Error("Invalid action");
    }
  } catch (error) {
    console.error("Arrow API error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

interface WorkflowStep {
  step: number;
  name: string;
  status: "pending" | "running" | "completed" | "failed" | "warning" | "skipped";
  message: string;
  data?: Record<string, unknown>;
}

interface SupabaseClientType {
  from: (table: string) => {
    select: (columns?: string) => {
      eq: (column: string, value: string) => {
        single: () => Promise<{ data: unknown; error: Error | null }>;
      };
    };
    insert: (data: unknown) => { select: () => { single: () => Promise<{ data: unknown; error: Error | null }> } };
    update: (data: unknown) => { eq: (column: string, value: string) => Promise<{ error: Error | null }> };
  };
}

// Execute complete procurement workflow
async function executeProcurementWorkflow(supabase: SupabaseClientType, userId: string, quoteId: string) {
  const workflow: {
    status: string;
    steps: WorkflowStep[];
    quoteId: string;
    startTime: string;
    endTime?: string;
    error?: string;
  } = {
    status: "running",
    steps: [],
    quoteId,
    startTime: new Date().toISOString(),
  };

  try {
    // STEP 1: Validate quote
    const { data: quote, error: quoteError } = await supabase
      .from("quotes")
      .select("*")
      .eq("id", quoteId)
      .eq("user_id", userId)
      .single();

    if (quoteError || !quote) {
      throw new Error("Quote not found or access denied");
    }

    workflow.steps.push({
      step: 1,
      name: "Validate Quote",
      status: "completed",
      message: "Quote validated successfully",
    });

    // Check expiration
    if (new Date(quote.expires_at) < new Date()) {
      throw new Error("Quote has expired");
    }

    // STEP 2: Check inventory
    const products = quote.products || [];
    const inventoryChecks = [];
    
    for (const product of products) {
      const sku = product.sku || `GEN-${product.name?.substring(0, 8).toUpperCase().replace(/\s/g, '')}`;
      const inventory = checkInventory(sku, product.quantity || 1);
      inventoryChecks.push(inventory);
      
      if (!inventory.inStock) {
        workflow.steps.push({
          step: 2,
          name: "Check Inventory",
          status: "warning",
          message: `Limited stock for ${product.name}. Lead time: ${inventory.leadTimeDays} days`,
        });
      }
    }

    workflow.steps.push({
      step: 2,
      name: "Check Inventory",
      status: "completed",
      message: "Inventory verified",
      data: { inventoryChecks },
    });

    // STEP 3: Submit deal registration
    const vendor = determineVendor(products);
    const dealResult = submitDealRegistration({
      action: "submit_deal",
      quoteId,
      vendor,
      customerName: "Customer",
      opportunityValue: quote.total_amount,
      closeDate: quote.expires_at,
      products: products.map((p: { sku?: string; name?: string; quantity?: number; price?: number }) => ({
        sku: p.sku || "UNKNOWN",
        name: p.name,
        quantity: p.quantity || 1,
        unitPrice: p.price,
      })),
    });

    // Save deal registration
    await supabase.from("deal_registrations").insert({
      user_id: userId,
      quote_id: quoteId,
      vendor,
      deal_number: dealResult.dealId,
      status: "pending",
      opportunity_value: quote.total_amount,
      arrow_reference: dealResult.arrowReference,
      vendor_reference: dealResult.vendorReference,
      metadata: dealResult,
    });

    workflow.steps.push({
      step: 3,
      name: "Submit Deal Registration",
      status: "completed",
      message: `Deal ${dealResult.dealId} submitted to ${vendor}`,
      data: dealResult,
    });

    // STEP 4: Simulate approval (instant for demo)
    workflow.steps.push({
      step: 4,
      name: "Deal Approval",
      status: "completed",
      message: "Deal registration approved",
    });

    // STEP 5: Generate PO
    const poNumber = `PO-${quote.quote_number?.replace('NXT-', '') || Date.now()}`;
    
    const { data: existingPO } = await supabase
      .from("purchase_orders")
      .select("id")
      .eq("quote_id", quoteId)
      .single();

    let poId;
    if (existingPO) {
      poId = existingPO.id;
      await supabase
        .from("purchase_orders")
        .update({
          status: "processing",
          workflow_status: "generating",
          workflow_steps: workflow.steps,
        })
        .eq("id", poId);
    } else {
      const { data: newPO, error: poError } = await supabase
        .from("purchase_orders")
        .insert({
          quote_id: quoteId,
          user_id: userId,
          po_number: poNumber,
          status: "processing",
          total_amount: quote.total_amount,
          vendor,
          workflow_status: "generating",
          workflow_steps: workflow.steps,
        })
        .select()
        .single();

      if (poError) throw new Error("Failed to create PO");
      poId = newPO.id;
    }

    workflow.steps.push({
      step: 5,
      name: "Generate Purchase Order",
      status: "completed",
      message: `PO ${poNumber} created`,
      data: { poNumber, poId },
    });

    // STEP 6: Submit to Arrow
    const arrowResult = submitPurchaseOrder(poNumber, products);

    await supabase
      .from("purchase_orders")
      .update({
        arrow_order_id: arrowResult.orderId,
        arrow_confirmation: arrowResult.confirmationNumber,
        status: "submitted",
        workflow_status: "submitted",
        submitted_at: new Date().toISOString(),
      })
      .eq("id", poId);

    workflow.steps.push({
      step: 6,
      name: "Submit to Arrow",
      status: "completed",
      message: `Order ${arrowResult.orderId} submitted`,
      data: arrowResult,
    });

    // STEP 7: Confirmation
    workflow.steps.push({
      step: 7,
      name: "Send Confirmation",
      status: "completed",
      message: "Confirmation email queued",
    });

    // STEP 8: Update quote status
    await supabase
      .from("quotes")
      .update({
        stage: "procure",
        purchased_at: new Date().toISOString(),
      })
      .eq("id", quoteId);

    workflow.steps.push({
      step: 8,
      name: "Update Status",
      status: "completed",
      message: "Quote marked as purchased",
    });

    workflow.status = "completed";
    workflow.endTime = new Date().toISOString();

    // Update PO with final workflow
    await supabase
      .from("purchase_orders")
      .update({
        workflow_status: "completed",
        workflow_steps: workflow.steps,
      })
      .eq("id", poId);

    return {
      ...workflow,
      poNumber,
      arrowOrderId: arrowResult.orderId,
      confirmationNumber: arrowResult.confirmationNumber,
      message: "Purchase order submitted successfully!",
    };

  } catch (error) {
    workflow.status = "failed";
    workflow.error = error instanceof Error ? error.message : "Unknown error";
    workflow.endTime = new Date().toISOString();
    return workflow;
  }
}

function determineVendor(products: Array<{ vendor?: string; name?: string }>): string {
  for (const product of products) {
    if (product.vendor) return product.vendor;
    
    const name = (product.name || "").toLowerCase();
    if (name.includes("dell")) return "Dell";
    if (name.includes("hp") || name.includes("elitebook")) return "HP";
    if (name.includes("lenovo") || name.includes("thinkpad")) return "Lenovo";
    if (name.includes("microsoft") || name.includes("defender")) return "Microsoft";
    if (name.includes("cisco")) return "Cisco";
    if (name.includes("apple") || name.includes("macbook")) return "Apple";
  }
  return "Arrow Electronics";
}
