import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileSearch, 
  Mail, 
  Clock, 
  CheckCircle, 
  ShoppingCart, 
  Loader2,
  Package,
  AlertCircle,
} from "lucide-react";
import { QuoteStage } from "./QuoteLifecycle";
import { FinancialApproverModal } from "./FinancialApproverModal";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { arrowApi } from "@/lib/arrowApi";

interface QuoteProduct {
  name?: string;
  price?: number;
  msrp?: number;
  tier?: string;
}

interface QuoteActionButtonProps {
  quote: {
    id: string;
    quote_number: string;
    total_amount: number;
    stage: QuoteStage;
    products: QuoteProduct[];
    financial_approver_name?: string | null;
    financial_approver_email?: string | null;
    approval_requested_at?: string | null;
    approved_at?: string | null;
    deal_registration_status?: string | null;
  };
  onStageChange: (stage: QuoteStage, note?: string) => void;
  onRefresh?: () => void;
}

export const QuoteActionButton = ({
  quote,
  onStageChange,
  onRefresh,
}: QuoteActionButtonProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [showApproverModal, setShowApproverModal] = useState(false);
  const { toast } = useToast();

  const handleEvaluateQuote = async () => {
    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update quote to evaluating stage
      const { error: updateError } = await supabase
        .from("quotes")
        .update({
          stage: "evaluating",
          evaluation_started_at: new Date().toISOString(),
        })
        .eq("id", quote.id);

      if (updateError) throw updateError;

      // Submit deal registration
      toast({
        title: "Submitting Deal Registration",
        description: "Requesting protected pricing from vendor...",
      });

      try {
        const product = quote.products[0];
        const vendor = arrowApi.determineVendor(product?.name || "Product");
        
        const dealResult = await arrowApi.submitDealRegistration({
          quoteId: quote.id,
          vendor,
          customerName: "Customer",
          opportunityValue: quote.total_amount,
          closeDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          products: [{
            sku: arrowApi.generateSku(product?.name || "Product", vendor),
            name: product?.name || "Product",
            quantity: product?.quantity || 1,
            unitPrice: product?.price || quote.total_amount,
          }],
        });

        toast({
          title: "Deal Registration Submitted",
          description: `Status: ${dealResult.status || "Pending"}`,
        });
      } catch (dealError) {
        console.error("Deal registration error:", dealError);
        // Continue even if deal reg fails
      }

      // Record in history
      await supabase.from("quote_approval_history").insert([{
        quote_id: quote.id,
        action: "evaluation_started" as const,
        actor_email: user.email || "unknown",
        actor_name: user.user_metadata?.full_name || null,
        notes: "Quote moved to evaluation stage",
      }]);

      onStageChange("evaluating", "Evaluation started");
      
      toast({
        title: "Quote Under Evaluation",
        description: "You can now request financial approval.",
      });

      onRefresh?.();
    } catch (error) {
      console.error("Error evaluating quote:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to evaluate quote",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGeneratePOEmail = async () => {
    setIsProcessing(true);

    try {
      const product = quote.products[0];
      const productName = product?.name || "Product";
      
      const subject = encodeURIComponent(
        `Purchase Order Request - ${productName} - $${quote.total_amount.toLocaleString()}`
      );
      
      const body = encodeURIComponent(`Dear Procurement Team,

Please process the following approved purchase order:

QUOTE DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Quote Number: ${quote.quote_number}
Product: ${productName}
Total Amount: $${quote.total_amount.toLocaleString()}

Approved By: ${quote.financial_approver_name || quote.financial_approver_email || "Financial Approver"}
Approval Date: ${quote.approved_at ? new Date(quote.approved_at).toLocaleDateString() : "N/A"}

LINE ITEMS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${quote.products.map((p, i: number) => `
${i + 1}. ${p.name}
   SKU: ${"sku" in p ? (p as { sku?: string }).sku : "N/A"}
   Quantity: ${"quantity" in p ? (p as { quantity?: number }).quantity : 1}
   Unit Price: $${p.price?.toLocaleString() || "N/A"}
`).join("\n")}

TOTAL: $${quote.total_amount.toLocaleString()}

Payment Terms: NET30

This purchase has been approved through NXT's automated approval workflow.

Best regards`);

      window.location.href = `mailto:procurement@company.com?subject=${subject}&body=${body}`;

      toast({
        title: "PO Email Generated",
        description: "Opening your email client with PO details",
      });
    } catch (error) {
      console.error("Error generating PO email:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate PO email",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Determine button based on stage
  const renderActionButton = () => {
    switch (quote.stage) {
      case "received":
        return (
          <Button
            onClick={handleEvaluateQuote}
            disabled={isProcessing}
            className="gap-2"
            size="sm"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSearch className="w-4 h-4" />
            )}
            {isProcessing ? "Processing..." : "Evaluate Quote"}
          </Button>
        );

      case "evaluating":
        return (
          <Button
            onClick={() => setShowApproverModal(true)}
            disabled={isProcessing}
            className="gap-2"
            size="sm"
          >
            <Mail className="w-4 h-4" />
            Request Approval
          </Button>
        );

      case "approval":
        return (
          <div className="flex flex-col gap-1">
            <Button variant="secondary" size="sm" disabled className="gap-2">
              <Clock className="w-4 h-4" />
              Awaiting Approval
            </Button>
            {quote.financial_approver_name && (
              <span className="text-xs text-muted-foreground text-center">
                Sent to {quote.financial_approver_name}
              </span>
            )}
          </div>
        );

      case "validated":
        return (
          <Button
            onClick={handleGeneratePOEmail}
            disabled={isProcessing}
            size="sm"
            className="gap-2 bg-green-600 hover:bg-green-700"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShoppingCart className="w-4 h-4" />
            )}
            {isProcessing ? "Generating..." : "Submit PO"}
          </Button>
        );

      case "procure":
        return (
          <Button variant="outline" size="sm" className="gap-2" disabled>
            <Package className="w-4 h-4" />
            Order Placed
          </Button>
        );

      case "expired":
        return (
          <Button variant="outline" size="sm" className="gap-2" disabled>
            <AlertCircle className="w-4 h-4" />
            Expired
          </Button>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {renderActionButton()}
      
      <FinancialApproverModal
        open={showApproverModal}
        onOpenChange={setShowApproverModal}
        quote={quote}
        onSuccess={() => {
          setShowApproverModal(false);
          onRefresh?.();
        }}
      />
    </>
  );
};
