import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, Calendar, RefreshCw, Eye, Mail, FolderPlus, Folder, ShoppingCart, Loader2 } from "lucide-react";
import {
  QuoteStage,
  StageBadge,
  ExpirationBadge,
  StageChangeDropdown,
  StageHistoryEntry,
} from "./QuoteLifecycle";
import { cn } from "@/lib/utils";
import { EmailQuoteModal } from "./EmailQuoteModal";
import { AddQuoteToProjectModal } from "./AddQuoteToProjectModal";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { arrowApi, WorkflowResult } from "@/lib/arrowApi";
import { WorkflowProgressModal } from "./WorkflowProgressModal";
import { InventoryStatusBadge } from "./InventoryStatusBadge";

interface QuoteProduct {
  name: string;
  price: number;
  msrp: number;
  tier: string;
  specifications?: Record<string, string>;
  sku?: string;
  quantity?: number;
}

interface QuoteCardProps {
  quote: {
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
  };
  onView: () => void;
  onDelete: (e: React.MouseEvent) => void;
  onStageChange: (stage: QuoteStage, note?: string) => void;
  onProjectChange?: () => void;
  // Compare mode props
  compareMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (quoteId: string) => void;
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

export const QuoteCard = ({ 
  quote, 
  onView, 
  onDelete, 
  onStageChange, 
  onProjectChange,
  compareMode = false,
  isSelected = false,
  onToggleSelect,
}: QuoteCardProps) => {
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [isSubmittingPO, setIsSubmittingPO] = useState(false);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [workflowResult, setWorkflowResult] = useState<WorkflowResult | null>(null);
  const { toast } = useToast();
  
  const product = quote.products[0];
  const tier = tierConfig[product?.tier] || tierConfig.standard;
  const isExpired = quote.stage === "expired";
  const isProcured = quote.stage === "procure";

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const now = new Date();
  const expDate = new Date(quote.expires_at);
  const daysRemaining = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const isExpiringSoon = daysRemaining <= 7 && daysRemaining > 0 && !isExpired;

  const handleCardClick = () => {
    if (compareMode && onToggleSelect) {
      onToggleSelect(quote.id);
    } else {
      onView();
    }
  };

  const handleSubmitPO = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSubmittingPO(true);
    setShowWorkflowModal(true);
    setWorkflowResult({ 
      status: "running", 
      steps: [], 
      quoteId: quote.id, 
      startTime: new Date().toISOString() 
    });
    
    try {
      // Execute the full procurement workflow via Edge Function
      const result = await arrowApi.executeProcurementWorkflow(quote.id);
      setWorkflowResult(result);

      if (result.status === "completed") {
        // Update quote stage to "procure"
        onStageChange("procure", `PO ${result.poNumber} submitted via Arrow`);

        toast({
          title: "PO Submitted Successfully!",
          description: `Order ${result.arrowOrderId} confirmed by Arrow Electronics.`,
        });
      } else if (result.status === "failed") {
        throw new Error(result.error || "Workflow failed");
      }

    } catch (error: any) {
      console.error('Error submitting PO:', error);
      setWorkflowResult(prev => prev ? { ...prev, status: "failed", error: error.message } : null);
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit PO.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingPO(false);
    }
  };

  const handleWorkflowComplete = () => {
    setShowWorkflowModal(false);
    onProjectChange?.();
  };

  return (
    <>
      <Card
        className={cn(
          "hover:shadow-md transition-all cursor-pointer group relative",
          isExpired && "opacity-60 bg-muted/30",
          isExpiringSoon && "border-amber-500/50 shadow-amber-500/10",
          compareMode && "ring-2 ring-transparent hover:ring-primary/50",
          isSelected && "ring-2 ring-primary bg-primary/5"
        )}
        onClick={handleCardClick}
      >
        {/* Compare mode checkbox overlay */}
        {compareMode && (
          <div 
            className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-background/95 backdrop-blur-sm px-3 py-1.5 rounded-md shadow-sm border"
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => onToggleSelect?.(quote.id)}
              className="h-5 w-5"
            />
            <span className={cn(
              "text-xs font-medium",
              isSelected ? "text-primary" : "text-muted-foreground"
            )}>
              {isSelected ? "Selected" : "Select"}
            </span>
          </div>
        )}

        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-4">
            <div className={cn("space-y-2 flex-1 min-w-0", compareMode && "ml-24")}>
              <div className="flex items-center gap-2 flex-wrap">
                <StageBadge stage={quote.stage} />
                {quote.is_renewal && (
                  <Badge variant="outline" className="gap-1">
                    <RefreshCw className="w-3 h-3" />
                    Renewal
                  </Badge>
                )}
                {quote.budget_cycle && (
                  <Badge variant="outline" className="text-xs">
                    {quote.budget_cycle}
                  </Badge>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-lg">{quote.quote_number}</h3>
                <p className="text-sm text-muted-foreground truncate">{product?.name}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <ExpirationBadge
                expiresAt={quote.expires_at}
                stage={quote.stage}
                className="text-sm mb-1"
              />
              <span
                className={cn(
                  "text-2xl font-bold",
                  isExpired ? "text-muted-foreground line-through" : "text-primary"
                )}
              >
                {formatPrice(quote.total_amount)}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>Created {formatDate(quote.created_at)}</span>
              </div>
              <Badge className={tier.className}>{tier.label}</Badge>
              {product && (
                <InventoryStatusBadge
                  productName={product.name}
                  quantity={product.quantity || 1}
                  compact
                />
              )}
              {quote.project_name && (
                <Badge variant="outline" className="gap-1 text-xs">
                  <Folder className="w-3 h-3" />
                  {quote.project_name}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onView();
                }}
              >
                <Eye className="w-4 h-4 mr-1" />
                View
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setEmailModalOpen(true);
                }}
              >
                <Mail className="w-4 h-4 mr-1" />
                Email
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  console.log("Add to Project clicked, opening modal, quoteId:", quote.id);
                  setProjectModalOpen(true);
                }}
                title={quote.project_id ? "Change Project" : "Add to Project"}
              >
                {quote.project_id ? (
                  <Folder className="w-4 h-4 mr-1" />
                ) : (
                  <FolderPlus className="w-4 h-4 mr-1" />
                )}
                {quote.project_id ? "Project" : "Add to Project"}
              </Button>
              <StageChangeDropdown
                currentStage={quote.stage}
                onStageChange={onStageChange}
              />
              {isProcured ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled
                  className="gap-1"
                >
                  <ShoppingCart className="w-4 h-4" />
                  PO Sent
                </Button>
              ) : !isExpired && (
                <Button
                  size="sm"
                  className="gap-1 bg-primary hover:bg-primary/90"
                  disabled={isSubmittingPO}
                  onClick={handleSubmitPO}
                >
                  {isSubmittingPO ? (
                    <>
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      Submit PO
                    </>
                  )}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={onDelete}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modals rendered OUTSIDE the Card to prevent click conflicts */}
      <EmailQuoteModal
        open={emailModalOpen}
        onOpenChange={setEmailModalOpen}
        quote={quote}
      />

      <AddQuoteToProjectModal
        open={projectModalOpen}
        onOpenChange={(open) => {
          console.log("AddQuoteToProjectModal onOpenChange:", open);
          setProjectModalOpen(open);
        }}
        quoteId={quote.id}
        quoteName={product?.name || quote.quote_number}
        quoteAmount={quote.total_amount}
        currentProjectId={quote.project_id}
        onSuccess={onProjectChange}
      />

      <WorkflowProgressModal
        open={showWorkflowModal}
        onClose={() => setShowWorkflowModal(false)}
        workflow={workflowResult}
        onComplete={handleWorkflowComplete}
      />
    </>
  );
};
