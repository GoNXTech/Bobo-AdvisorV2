// Frontend service for Distributor API integrations
// Provides typed functions to call the backend edge functions

import { supabase } from "@/integrations/supabase/client";

// ============================================================================
// TYPES
// ============================================================================

export interface PricingProduct {
  sku: string;
  quantity: number;
  vendor?: string;
}

export interface PricingResult {
  sku: string;
  product_name: string;
  vendor_name: string;
  unit_price: number;
  distributor_cost: number;
  msrp: number;
  available_quantity: number;
  in_stock: boolean;
  lead_time_days: number;
  manufacturer_part_number?: string;
  volume_discounts?: Array<{ quantity: number; discount_percentage: number }>;
  best_distributor?: string;
}

export interface InventoryResult {
  sku: string;
  product_name: string;
  vendor: string;
  distributor: string;
  distributor_name: string;
  requested_quantity: number;
  available_quantity: number;
  in_stock: boolean;
  can_fulfill: boolean;
  lead_time_days: number;
  warehouse_locations?: string[];
  eta_date?: string;
  alternatives?: Array<{
    sku: string;
    name: string;
    available_quantity: number;
    unit_price: number;
  }>;
  best_distributor?: string;
}

export interface DealRegistrationData {
  quote_id?: string;
  vendor_name: string;
  distributor_name?: string;
  customer_info: {
    name: string;
    company: string;
    email?: string;
    phone?: string;
  };
  opportunity_value: number;
  expected_close_date?: string;
  products?: Array<{
    sku: string;
    name: string;
    quantity: number;
    unit_price: number;
  }>;
  project_description?: string;
  competitor_info?: string;
}

export interface DealRegistrationResult {
  success: boolean;
  deal_id?: string;
  deal_reg_number?: string;
  vendor_reference?: string;
  distributor_reference?: string;
  status: string;
  message: string;
  expected_approval_date?: string;
  protected_discount?: number;
  next_steps?: string[];
}

// ============================================================================
// PRICING API
// ============================================================================

export async function getDistributorPricing(
  products: PricingProduct[],
  options?: {
    distributor?: string;
    useCache?: boolean;
    forceRefresh?: boolean;
  }
): Promise<{
  success: boolean;
  source?: string;
  distributor?: string;
  prices?: PricingResult[];
  best_prices?: PricingResult[];
  all_pricing?: Array<{ distributor: string; prices: PricingResult[] }>;
  error?: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('distributor-pricing', {
      body: {
        products,
        distributor: options?.distributor,
        use_cache: options?.useCache ?? true,
        force_refresh: options?.forceRefresh ?? false,
      },
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Distributor pricing error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get pricing',
    };
  }
}

export async function getBestPricing(
  products: PricingProduct[]
): Promise<{
  success: boolean;
  best_prices?: PricingResult[];
  all_pricing?: Array<{ distributor: string; prices: PricingResult[] }>;
  error?: string;
}> {
  return getDistributorPricing(products);
}

// ============================================================================
// INVENTORY API
// ============================================================================

export async function checkInventory(
  products: PricingProduct[],
  options?: {
    distributors?: string[];
    includeAlternatives?: boolean;
  }
): Promise<{
  success: boolean;
  summary?: {
    total_products: number;
    can_fulfill_all: boolean;
    partial_fulfillment: boolean;
    distributors_checked: number;
  };
  best_availability?: InventoryResult[];
  by_distributor?: Array<{
    distributor: string;
    distributor_name: string;
    results: InventoryResult[];
  }>;
  error?: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('inventory-check', {
      body: {
        products,
        distributors: options?.distributors,
        include_alternatives: options?.includeAlternatives ?? false,
      },
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Inventory check error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to check inventory',
    };
  }
}

// ============================================================================
// DEAL REGISTRATION API
// ============================================================================

export async function submitDealRegistration(
  data: DealRegistrationData
): Promise<DealRegistrationResult> {
  try {
    const { data: result, error } = await supabase.functions.invoke('deal-registration-submit', {
      body: {
        action: 'submit',
        ...data,
      },
    });

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Deal registration error:', error);
    return {
      success: false,
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to submit deal registration',
    };
  }
}

export async function checkDealStatus(
  dealId: string
): Promise<{
  success: boolean;
  deal_id?: string;
  status?: string;
  details?: any;
  error?: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('deal-registration-submit', {
      body: {
        action: 'check_status',
        deal_id: dealId,
      },
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Deal status check error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to check deal status',
    };
  }
}

export async function withdrawDealRegistration(
  dealId: string
): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('deal-registration-submit', {
      body: {
        action: 'withdraw',
        deal_id: dealId,
      },
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Deal withdrawal error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to withdraw deal registration',
    };
  }
}

// ============================================================================
// DISTRIBUTOR DATA API
// ============================================================================

export async function getDistributors(): Promise<{
  success: boolean;
  distributors?: Array<{
    id: string;
    distributor_name: string;
    display_name: string;
    supports_pricing: boolean;
    supports_inventory: boolean;
    supports_deal_registration: boolean;
    specializations: string[];
    vendor_partners: string[];
  }>;
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('distributor_partners')
      .select('*')
      .eq('is_active', true)
      .order('display_name');

    if (error) throw error;
    
    return {
      success: true,
      distributors: data,
    };
  } catch (error) {
    console.error('Get distributors error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get distributors',
    };
  }
}

export async function getVendors(): Promise<{
  success: boolean;
  vendors?: Array<{
    id: string;
    vendor_name: string;
    display_name: string;
    is_partner: boolean;
    partner_tier: string | null;
    requires_deal_registration: boolean;
    standard_margin_percentage: number | null;
    product_categories: string[];
    primary_distributor: string | null;
  }>;
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('vendor_partners')
      .select('*')
      .eq('is_active', true)
      .order('display_name');

    if (error) throw error;
    
    return {
      success: true,
      vendors: data,
    };
  } catch (error) {
    console.error('Get vendors error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get vendors',
    };
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export function calculateMargin(
  cost: number,
  sellPrice: number
): { margin: number; marginPercentage: number } {
  const margin = sellPrice - cost;
  const marginPercentage = cost > 0 ? (margin / cost) * 100 : 0;
  
  return {
    margin: Math.round(margin * 100) / 100,
    marginPercentage: Math.round(marginPercentage * 100) / 100,
  };
}

export function calculateVolumePrice(
  basePrice: number,
  quantity: number,
  volumeDiscounts?: Array<{ quantity: number; discount_percentage: number }>
): number {
  if (!volumeDiscounts || volumeDiscounts.length === 0) {
    return basePrice;
  }
  
  // Find applicable discount
  const applicableDiscount = volumeDiscounts
    .filter(d => quantity >= d.quantity)
    .sort((a, b) => b.quantity - a.quantity)[0];
  
  if (!applicableDiscount) {
    return basePrice;
  }
  
  return Math.round(basePrice * (1 - applicableDiscount.discount_percentage / 100) * 100) / 100;
}

export function formatLeadTime(days: number): string {
  if (days === 0) return 'In stock';
  if (days === 1) return '1 day';
  if (days <= 5) return `${days} days`;
  if (days <= 14) return '1-2 weeks';
  if (days <= 30) return '2-4 weeks';
  return `${Math.ceil(days / 7)} weeks`;
}

export function getAvailabilityStatus(
  available: number,
  requested: number
): 'in_stock' | 'low_stock' | 'partial' | 'out_of_stock' {
  if (available === 0) return 'out_of_stock';
  if (available < requested) return 'partial';
  if (available < requested * 2) return 'low_stock';
  return 'in_stock';
}
