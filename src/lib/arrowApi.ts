// Arrow API client for frontend
import { supabase } from "@/integrations/supabase/client";

export interface InventoryResult {
  sku: string;
  inStock: boolean;
  available: number;
  leadTimeDays: number;
  vendor?: string;
  lastUpdated: string;
}

export interface PricingResult {
  sku: string;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  totalPrice: number;
  msrp: number;
  margin: number;
  volumeDiscount: number;
  savings?: number;
  currency: string;
  validUntil: string;
}

export interface DealRegistrationResult {
  success: boolean;
  dealId: string;
  arrowReference: string;
  vendorReference: string;
  status: string;
  message: string;
  expectedApprovalDate: string;
  protectedMargin?: number;
  rebatePercentage?: number;
  nextSteps: string[];
}

export interface WorkflowStep {
  step: number;
  name: string;
  status: "pending" | "running" | "completed" | "failed" | "warning" | "skipped";
  message: string;
  data?: Record<string, unknown>;
}

export interface WorkflowResult {
  status: "running" | "completed" | "failed";
  steps: WorkflowStep[];
  quoteId: string;
  startTime: string;
  endTime?: string;
  poNumber?: string;
  arrowOrderId?: string;
  confirmationNumber?: string;
  message?: string;
  error?: string;
}

export interface POSubmitResult {
  success: boolean;
  orderId: string;
  confirmationNumber: string;
  customerPO: string;
  status: string;
  estimatedDelivery: string;
  message: string;
  trackingUrl: string;
}

class ArrowApiClient {
  private async callEdgeFunction(body: object) {
    const { data, error } = await supabase.functions.invoke("arrow-api", {
      body,
    });

    if (error) {
      throw new Error(error.message || "Arrow API call failed");
    }

    return data;
  }

  async checkInventory(sku: string, quantity: number = 1): Promise<InventoryResult> {
    return this.callEdgeFunction({
      action: "check_inventory",
      sku,
      quantity,
    });
  }

  async getPricing(sku: string, quantity: number = 1): Promise<PricingResult> {
    return this.callEdgeFunction({
      action: "get_pricing",
      sku,
      quantity,
    });
  }

  async submitDealRegistration(
    quoteIdOrData: string | {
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
    },
    productName?: string,
    amount?: number
  ): Promise<DealRegistrationResult> {
    // Support both simplified and full API
    if (typeof quoteIdOrData === "string") {
      return this.callEdgeFunction({
        action: "submit_deal",
        quoteId: quoteIdOrData,
        vendor: productName ? this.determineVendor(productName) : "Unknown",
        opportunityValue: amount || 0,
        products: productName ? [{ name: productName, quantity: 1, unitPrice: amount || 0, sku: this.generateSku(productName) }] : [],
      });
    }
    return this.callEdgeFunction({
      action: "submit_deal",
      ...quoteIdOrData,
    });
  }

  async submitPurchaseOrder(data: {
    quoteId: string;
    poNumber: string;
    shippingAddress?: object;
    billingAddress?: object;
  }): Promise<POSubmitResult> {
    return this.callEdgeFunction({
      action: "submit_po",
      ...data,
    });
  }

  async executeProcurementWorkflow(quoteId: string): Promise<WorkflowResult> {
    return this.callEdgeFunction({
      action: "execute_workflow",
      quoteId,
    });
  }

  // Generate SKU from product name
  generateSku(productName: string, vendor?: string): string {
    const vendorPrefix = vendor ? vendor.substring(0, 4).toUpperCase() : "GEN";
    const namePart = productName
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 8)
      .toUpperCase();
    return `${vendorPrefix}-${namePart}`;
  }

  // Determine vendor from product name
  determineVendor(productName: string): string {
    const name = productName.toLowerCase();
    if (name.includes("dell")) return "Dell";
    if (name.includes("hp") || name.includes("elitebook") || name.includes("probook")) return "HP";
    if (name.includes("lenovo") || name.includes("thinkpad") || name.includes("ideapad")) return "Lenovo";
    if (name.includes("microsoft") || name.includes("defender") || name.includes("surface")) return "Microsoft";
    if (name.includes("cisco") || name.includes("meraki")) return "Cisco";
    if (name.includes("apple") || name.includes("macbook") || name.includes("imac")) return "Apple";
    if (name.includes("crowdstrike") || name.includes("falcon")) return "CrowdStrike";
    if (name.includes("sentinel")) return "SentinelOne";
    return "Unknown";
  }
}

export const arrowApi = new ArrowApiClient();
