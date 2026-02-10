// Margin Calculation Engine
// Transparent margin calculator for NXT platform

export interface MarginResult {
  distributor_cost: number;
  nxt_margin_percentage: number;
  nxt_margin_amount: number;
  unit_price: number;
  total_cost: number;
  total_price: number;
  total_margin: number;
}

export interface RebateResult {
  program_name: string;
  rebate_percentage: number;
  rebate_amount: number;
  expected_payment_date: string;
}

export interface VendorProgram {
  name: string;
  percentage: number;
  minimum_value: number;
  required_products?: string[];
  payment_days?: number;
}

export class MarginCalculator {
  // NXT's transparent margin model
  static calculateMargins(
    distributorCost: number,
    quantity: number = 1
  ): MarginResult {
    const baseMarginPercentage = 0.15; // 15% base margin

    // Volume-based margin adjustments
    let marginAdjustment = 0;
    if (quantity >= 500) marginAdjustment = -0.03;
    else if (quantity >= 100) marginAdjustment = -0.02;
    else if (quantity >= 50) marginAdjustment = -0.01;

    const finalMarginPercentage = baseMarginPercentage + marginAdjustment;
    const unitPrice =
      Math.round(distributorCost * (1 + finalMarginPercentage) * 100) / 100;
    const marginPerUnit = Math.round((unitPrice - distributorCost) * 100) / 100;

    return {
      distributor_cost: distributorCost,
      nxt_margin_percentage:
        Math.round(finalMarginPercentage * 100 * 100) / 100,
      nxt_margin_amount: marginPerUnit,
      unit_price: unitPrice,
      total_cost: Math.round(distributorCost * quantity * 100) / 100,
      total_price: Math.round(unitPrice * quantity * 100) / 100,
      total_margin: Math.round(marginPerUnit * quantity * 100) / 100,
    };
  }

  // Calculate potential rebates for a quote
  static calculateRebates(
    quote: { total_amount: number; products: Array<{ category?: string }> },
    vendorPrograms: VendorProgram[]
  ): RebateResult[] {
    const rebates: RebateResult[] = [];

    for (const program of vendorPrograms) {
      if (this.qualifiesForRebate(quote, program)) {
        const rebateAmount =
          Math.round(quote.total_amount * (program.percentage / 100) * 100) /
          100;

        rebates.push({
          program_name: program.name,
          rebate_percentage: program.percentage,
          rebate_amount: rebateAmount,
          expected_payment_date: this.calculateRebatePaymentDate(program),
        });
      }
    }

    return rebates;
  }

  // Calculate total savings summary for a quote
  static calculateSavings(
    products: Array<{
      distributor_cost: number;
      msrp: number;
      quantity: number;
    }>
  ) {
    let totalDistributorCost = 0;
    let totalMsrp = 0;
    let totalNxtPrice = 0;

    for (const product of products) {
      const margin = this.calculateMargins(
        product.distributor_cost,
        product.quantity
      );
      totalDistributorCost += margin.total_cost;
      totalMsrp += product.msrp * product.quantity;
      totalNxtPrice += margin.total_price;
    }

    const savingsVsMsrp = Math.round((totalMsrp - totalNxtPrice) * 100) / 100;
    const savingsPercentage =
      totalMsrp > 0
        ? Math.round((savingsVsMsrp / totalMsrp) * 100 * 100) / 100
        : 0;

    return {
      total_distributor_cost: totalDistributorCost,
      total_msrp: totalMsrp,
      total_nxt_price: totalNxtPrice,
      total_nxt_margin:
        Math.round((totalNxtPrice - totalDistributorCost) * 100) / 100,
      savings_vs_msrp: savingsVsMsrp,
      savings_percentage: savingsPercentage,
    };
  }

  private static qualifiesForRebate(
    quote: { total_amount: number; products: Array<{ category?: string }> },
    program: VendorProgram
  ): boolean {
    if (quote.total_amount < program.minimum_value) {
      return false;
    }

    if (program.required_products) {
      const hasRequired = program.required_products.every((req) =>
        quote.products.some((p) => p.category === req)
      );
      if (!hasRequired) return false;
    }

    return true;
  }

  private static calculateRebatePaymentDate(program: VendorProgram): string {
    const date = new Date();
    date.setDate(date.getDate() + (program.payment_days || 90));
    return date.toISOString().split("T")[0];
  }
}
