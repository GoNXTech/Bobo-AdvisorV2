import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Check, X, DollarSign, Calendar, Package, Info, ShoppingCart } from "lucide-react";
import { StageBadge, QuoteStage, StageHistoryEntry } from "./QuoteLifecycle";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface QuoteProduct {
  name: string;
  price: number;
  msrp: number;
  tier: string;
  specifications?: Record<string, string>;
}

interface Quote {
  id: string;
  quote_number: string;
  products: QuoteProduct[];
  total_amount: number;
  status: string;
  notes: string | null;
  created_at: string;
  expires_at: string;
  stage: QuoteStage;
  stage_history: StageHistoryEntry[];
  is_renewal: boolean;
  budget_cycle: string | null;
  project_id?: string | null;
  project_name?: string | null;
}

interface QuoteComparisonModalProps {
  quotes: Quote[];
  open: boolean;
  onClose: () => void;
  onSelectQuote?: (quoteId: string) => void;
}

const tierConfig: Record<string, { label: string; className: string }> = {
  affordable: {
    label: "Affordable",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  },
  standard: {
    label: "Standard",
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  },
  premium: {
    label: "Premium",
    className: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  },
};

export const QuoteComparisonModal = ({
  quotes,
  open,
  onClose,
  onSelectQuote,
}: QuoteComparisonModalProps) => {
  const { toast } = useToast();
  const [submittingPO, setSubmittingPO] = useState<string | null>(null);

  if (quotes.length !== 2) return null;

  const [quote1, quote2] = quotes;
  const product1 = quote1.products[0];
  const product2 = quote2.products[0];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getExpirationDays = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diffTime = expires.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const priceDiff = quote1.total_amount - quote2.total_amount;
  const lowerPriceQuote = priceDiff < 0 ? 1 : priceDiff > 0 ? 2 : 0;

  const msrp1 = product1?.msrp || 0;
  const msrp2 = product2?.msrp || 0;
  const savings1 = msrp1 - product1?.price;
  const savings2 = msrp2 - product2?.price;
  const betterSavings = savings1 > savings2 ? 1 : savings1 < savings2 ? 2 : 0;

  const expDays1 = getExpirationDays(quote1.expires_at);
  const expDays2 = getExpirationDays(quote2.expires_at);
  const longerExpiry = expDays1 > expDays2 ? 1 : expDays1 < expDays2 ? 2 : 0;

  const handleSubmitPO = async (quote: Quote) => {
    setSubmittingPO(quote.id);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const poNumber = `PO-${quote.quote_number.replace('NXT-', '')}`;

      const { error: poError } = await supabase
        .from('purchase_orders')
        .insert({
          quote_id: quote.id,
          user_id: user.id,
          project_id: quote.project_id || null,
          po_number: poNumber,
          status: 'pending_submission',
          total_amount: quote.total_amount,
          vendor: 'Arrow Electronics',
          submitted_at: new Date().toISOString()
        });

      if (poError) throw poError;

      // Update quote stage to "procure"
      await supabase
        .from('quotes')
        .update({ stage: 'procure' })
        .eq('id', quote.id);

      toast({
        title: "PO Submitted!",
        description: `Purchase Order ${poNumber} has been created.`,
      });

      onClose();
    } catch (error) {
      console.error('Error submitting PO:', error);
      toast({
        title: "Submission Failed",
        description: error instanceof Error ? error.message : "Failed to submit PO.",
        variant: "destructive",
      });
    } finally {
      setSubmittingPO(null);
    }
  };

  // Gather all unique spec keys from both products
  const allSpecKeys = new Set<string>();
  if (product1?.specifications) {
    Object.keys(product1.specifications).forEach(key => allSpecKeys.add(key));
  }
  if (product2?.specifications) {
    Object.keys(product2.specifications).forEach(key => allSpecKeys.add(key));
  }

  const ComparisonRow = ({
    label,
    value1,
    value2,
    highlight,
    highlightWinner,
    icon: Icon,
  }: {
    label: string;
    value1: React.ReactNode;
    value2: React.ReactNode;
    highlight?: boolean;
    highlightWinner?: 1 | 2 | 0;
    icon?: React.ComponentType<{ className?: string }>;
  }) => (
    <TableRow className={cn(highlight && "bg-amber-50 dark:bg-amber-950/20")}>
      <TableCell className="font-medium bg-muted/50 w-[200px]">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
          {label}
        </div>
      </TableCell>
      <TableCell
        className={cn(
          "text-center",
          highlight && highlightWinner === 1 && "bg-emerald-50 dark:bg-emerald-950/30 font-semibold"
        )}
      >
        <div className="flex items-center justify-center gap-2">
          {highlightWinner === 1 && (
            <Badge className="bg-emerald-500 text-white text-xs">💰 Better</Badge>
          )}
          {value1}
        </div>
      </TableCell>
      <TableCell
        className={cn(
          "text-center",
          highlight && highlightWinner === 2 && "bg-emerald-50 dark:bg-emerald-950/30 font-semibold"
        )}
      >
        <div className="flex items-center justify-center gap-2">
          {highlightWinner === 2 && (
            <Badge className="bg-emerald-500 text-white text-xs">💰 Better</Badge>
          )}
          {value2}
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] p-0 flex flex-col overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b flex-shrink-0">
          <DialogTitle className="text-2xl font-bold">
            Compare Quotes
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Side-by-side comparison of selected quotes. Differences are highlighted in yellow.
          </p>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="p-6">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[200px]">Category</TableHead>
                  <TableHead className="text-center min-w-[250px]">
                    <div className="space-y-2">
                      <p className="font-bold text-lg">{product1?.name || quote1.quote_number}</p>
                      <StageBadge stage={quote1.stage} size="sm" />
                    </div>
                  </TableHead>
                  <TableHead className="text-center min-w-[250px]">
                    <div className="space-y-2">
                      <p className="font-bold text-lg">{product2?.name || quote2.quote_number}</p>
                      <StageBadge stage={quote2.stage} size="sm" />
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Quote Number */}
                <ComparisonRow
                  label="Quote Number"
                  value1={quote1.quote_number}
                  value2={quote2.quote_number}
                  icon={Info}
                />

                {/* Total Price */}
                <ComparisonRow
                  label="Total Price"
                  value1={formatCurrency(quote1.total_amount)}
                  value2={formatCurrency(quote2.total_amount)}
                  highlight={priceDiff !== 0}
                  highlightWinner={lowerPriceQuote as 0 | 1 | 2}
                  icon={DollarSign}
                />

                {/* MSRP */}
                <ComparisonRow
                  label="MSRP"
                  value1={formatCurrency(msrp1)}
                  value2={formatCurrency(msrp2)}
                />

                {/* Savings from MSRP */}
                <ComparisonRow
                  label="Savings from MSRP"
                  value1={
                    <span className="text-emerald-600">
                      {formatCurrency(savings1)} ({((savings1 / msrp1) * 100).toFixed(0)}%)
                    </span>
                  }
                  value2={
                    <span className="text-emerald-600">
                      {formatCurrency(savings2)} ({((savings2 / msrp2) * 100).toFixed(0)}%)
                    </span>
                  }
                  highlight={betterSavings !== 0}
                  highlightWinner={betterSavings as 0 | 1 | 2}
                />

                {/* Tier */}
                <ComparisonRow
                  label="Tier"
                  value1={
                    <Badge className={tierConfig[product1?.tier]?.className || tierConfig.standard.className}>
                      {tierConfig[product1?.tier]?.label || "Standard"}
                    </Badge>
                  }
                  value2={
                    <Badge className={tierConfig[product2?.tier]?.className || tierConfig.standard.className}>
                      {tierConfig[product2?.tier]?.label || "Standard"}
                    </Badge>
                  }
                  highlight={product1?.tier !== product2?.tier}
                  icon={Package}
                />

                {/* Expiration */}
                <ComparisonRow
                  label="Expires"
                  value1={
                    <div>
                      <p>{formatDate(quote1.expires_at)}</p>
                      <p className={cn(
                        "text-sm",
                        expDays1 <= 7 ? "text-destructive" : "text-muted-foreground"
                      )}>
                        {expDays1 > 0 ? `${expDays1} days left` : "Expired"}
                      </p>
                    </div>
                  }
                  value2={
                    <div>
                      <p>{formatDate(quote2.expires_at)}</p>
                      <p className={cn(
                        "text-sm",
                        expDays2 <= 7 ? "text-destructive" : "text-muted-foreground"
                      )}>
                        {expDays2 > 0 ? `${expDays2} days left` : "Expired"}
                      </p>
                    </div>
                  }
                  highlight={longerExpiry !== 0}
                  highlightWinner={longerExpiry as 0 | 1 | 2}
                  icon={Calendar}
                />

                {/* Created Date */}
                <ComparisonRow
                  label="Created"
                  value1={formatDate(quote1.created_at)}
                  value2={formatDate(quote2.created_at)}
                />

                {/* Project */}
                <ComparisonRow
                  label="Project"
                  value1={quote1.project_name || <span className="text-muted-foreground">Not assigned</span>}
                  value2={quote2.project_name || <span className="text-muted-foreground">Not assigned</span>}
                  highlight={quote1.project_name !== quote2.project_name}
                />

                {/* Specifications Section Header */}
                {allSpecKeys.size > 0 && (
                  <TableRow className="bg-primary/5">
                    <TableCell colSpan={3} className="font-bold text-primary py-3">
                      <Package className="inline h-4 w-4 mr-2" />
                      Product Specifications
                    </TableCell>
                  </TableRow>
                )}

                {/* Specifications */}
                {Array.from(allSpecKeys).map((specKey) => {
                  const spec1 = product1?.specifications?.[specKey] || "—";
                  const spec2 = product2?.specifications?.[specKey] || "—";
                  const isDifferent = spec1 !== spec2;

                  return (
                    <ComparisonRow
                      key={specKey}
                      label={specKey}
                      value1={spec1}
                      value2={spec2}
                      highlight={isDifferent}
                    />
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </ScrollArea>

        <Separator />

        {/* Action Footer */}
        <div className="px-6 py-4 bg-muted/30 flex-shrink-0">
          <div className="flex items-center justify-center gap-4">
            <Button
              size="lg"
              variant="outline"
              className="min-w-[200px] gap-2"
              onClick={() => {
                onSelectQuote?.(quote1.id);
                onClose();
              }}
            >
              <Check className="h-4 w-4" />
              Select {product1?.name?.split(' ').slice(0, 2).join(' ') || "Quote 1"}
            </Button>
            <Button
              size="lg"
              className="min-w-[200px] gap-2 bg-primary hover:bg-primary/90"
              disabled={submittingPO !== null}
              onClick={() => handleSubmitPO(lowerPriceQuote === 2 ? quote2 : quote1)}
            >
              {submittingPO ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  Submit PO for {lowerPriceQuote === 2 ? "Cheaper" : "Quote 1"}
                </>
              )}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="min-w-[200px] gap-2"
              onClick={() => {
                onSelectQuote?.(quote2.id);
                onClose();
              }}
            >
              <Check className="h-4 w-4" />
              Select {product2?.name?.split(' ').slice(0, 2).join(' ') || "Quote 2"}
            </Button>
          </div>
          <div className="text-center mt-3">
            <Button variant="ghost" onClick={onClose}>
              <X className="h-4 w-4 mr-2" />
              Cancel Comparison
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
