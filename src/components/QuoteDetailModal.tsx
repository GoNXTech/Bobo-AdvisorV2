import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Calendar,
  Package,
  DollarSign,
  FileText,
  Download,
  Mail,
  Edit,
  ShoppingCart,
  X,
  Cpu,
  HardDrive,
  Monitor,
  Wifi,
  RefreshCw,
  Loader2,
  MessageCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  QuoteStage,
  StageBadge,
  ExpirationBadge,
  StageChangeDropdown,
  StageTimeline,
  StageHistoryEntry,
} from "./QuoteLifecycle";
import { arrowApi, WorkflowResult } from "@/lib/arrowApi";
import { WorkflowProgressModal } from "./WorkflowProgressModal";
import { InventoryStatusBadge } from "./InventoryStatusBadge";
import { useQuoteConversation } from "@/hooks/useQuoteConversation";

interface QuoteProduct {
  name: string;
  price: number;
  msrp: number;
  tier: string;
  specifications?: Record<string, string>;
  sku?: string;
  quantity?: number;
  category?: string;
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
  is_renewal?: boolean;
  budget_cycle?: string | null;
}

interface QuoteDetailModalProps {
  quote: Quote | null;
  open: boolean;
  onClose: () => void;
  onGenerateBusinessCase: (quote: Quote) => void;
  onStageChange?: (stage: QuoteStage, note?: string) => void;
  onRequestNewQuote?: (quote: Quote) => void;
  onContinueConversation?: (quoteId: string, conversationId: string) => void;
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

const getSpecIcon = (key: string) => {
  const keyLower = key.toLowerCase();
  if (keyLower.includes("processor") || keyLower.includes("cpu")) return Cpu;
  if (keyLower.includes("storage") || keyLower.includes("ssd") || keyLower.includes("hdd")) return HardDrive;
  if (keyLower.includes("display") || keyLower.includes("screen")) return Monitor;
  if (keyLower.includes("network") || keyLower.includes("wifi")) return Wifi;
  return Package;
};

export const QuoteDetailModal = ({
  quote,
  open,
  onClose,
  onGenerateBusinessCase,
  onStageChange,
  onRequestNewQuote,
  onContinueConversation,
}: QuoteDetailModalProps) => {
  const { toast } = useToast();
  const [isSubmittingPO, setIsSubmittingPO] = useState(false);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [workflowResult, setWorkflowResult] = useState<WorkflowResult | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  
  const { getQuoteConversation, markConversationContinued } = useQuoteConversation();

  // Load conversation link when modal opens
  useEffect(() => {
    if (open && quote?.id) {
      loadConversationLink();
    }
  }, [open, quote?.id]);

  const loadConversationLink = async () => {
    if (!quote?.id) return;
    setIsLoadingConversation(true);
    try {
      const convId = await getQuoteConversation(quote.id);
      setConversationId(convId);
    } catch (error) {
      console.error('Error loading conversation link:', error);
    } finally {
      setIsLoadingConversation(false);
    }
  };

  const handleContinueConversation = async () => {
    if (!conversationId || !quote?.id) {
      toast({
        title: "No Conversation Found",
        description: "This quote wasn't generated from a conversation.",
        variant: "destructive",
      });
      return;
    }

    // Mark that user continued from this quote
    await markConversationContinued(quote.id);

    // Call the callback to navigate to chat
    if (onContinueConversation) {
      onContinueConversation(quote.id, conversationId);
    }

    onClose();
  };

  if (!quote) return null;

  const isExpired = quote.stage === "expired";

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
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

  const handleDownloadPDF = () => {
    toast({
      title: "Coming Soon",
      description: "PDF download will be available shortly.",
    });
  };

  const handleEmailQuote = () => {
    toast({
      title: "Coming Soon",
      description: "Email functionality will be available shortly.",
    });
  };

  const handleEditQuote = () => {
    toast({
      title: "Coming Soon",
      description: "Quote editing will be available shortly.",
    });
  };

  const handlePurchase = () => {
    if (onStageChange && quote.stage !== "procure") {
      onStageChange("procure", "Submitted for purchase");
    } else {
      toast({
        title: "Coming Soon",
        description: "Purchase workflow will be available shortly.",
      });
    }
  };

  const handleSubmitPO = async () => {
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
        if (onStageChange) {
          onStageChange("procure", `PO ${result.poNumber} submitted via Arrow`);
        }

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
        description: error.message || "Failed to submit PO. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingPO(false);
    }
  };

  const handleWorkflowComplete = () => {
    setShowWorkflowModal(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-0 flex-shrink-0">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <StageBadge stage={quote.stage} size="lg" />
                {quote.is_renewal && (
                  <Badge variant="outline" className="gap-1">
                    <RefreshCw className="w-3 h-3" />
                    Renewal
                  </Badge>
                )}
                {quote.budget_cycle && (
                  <Badge variant="outline">{quote.budget_cycle}</Badge>
                )}
              </div>
              <DialogTitle className="text-2xl">{quote.quote_number}</DialogTitle>
              <div className="flex items-center gap-2 flex-wrap">
                {quote.products[0] && (
                  <Badge className={tierConfig[quote.products[0].tier]?.className}>
                    {tierConfig[quote.products[0].tier]?.label || quote.products[0].tier}
                  </Badge>
                )}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6 space-y-6">
            {/* Quote Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Calendar className="w-4 h-4" />
                    <span className="text-xs">Created</span>
                  </div>
                  <p className="font-medium">{formatDate(quote.created_at)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Calendar className="w-4 h-4" />
                    <span className="text-xs">Expiration</span>
                  </div>
                  <ExpirationBadge
                    expiresAt={quote.expires_at}
                    stage={quote.stage}
                    className="text-sm font-medium"
                  />
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Package className="w-4 h-4" />
                    <span className="text-xs">Products</span>
                  </div>
                  <p className="font-medium">{quote.products.length} item{quote.products.length !== 1 ? "s" : ""}</p>
                </CardContent>
              </Card>
              <Card className={isExpired ? "bg-muted/30" : "bg-primary/5 border-primary/20"}>
                <CardContent className="p-4">
                  <div className={`flex items-center gap-2 mb-1 ${isExpired ? "text-muted-foreground" : "text-primary"}`}>
                    <DollarSign className="w-4 h-4" />
                    <span className="text-xs">Total</span>
                  </div>
                  <p className={`font-bold text-xl ${isExpired ? "text-muted-foreground line-through" : "text-primary"}`}>
                    {formatPrice(quote.total_amount)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Stage Timeline */}
            <Card>
              <CardContent className="p-4">
                <StageTimeline
                  stageHistory={quote.stage_history || []}
                  currentStage={quote.stage}
                />
              </CardContent>
            </Card>

            {/* Products */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Products</h3>
              <Accordion type="multiple" className="space-y-3">
                {quote.products.map((product, index) => {
                  const tier = tierConfig[product.tier] || tierConfig.standard;
                  const savings = product.msrp - product.price;
                  const quantity = product.quantity || 1;

                  return (
                    <AccordionItem
                      key={index}
                      value={`product-${index}`}
                      className="border rounded-lg px-4"
                    >
                      <AccordionTrigger className="hover:no-underline py-4">
                        <div className="flex items-center justify-between w-full pr-4">
                          <div className="flex items-center gap-3 text-left">
                            <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                              <Package className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium">{product.name}</p>
                              {product.sku && (
                                <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <Badge className={tier.className}>{tier.label}</Badge>
                            <span className={`font-bold ${isExpired ? "text-muted-foreground" : "text-primary"}`}>
                              {formatPrice(product.price)}
                            </span>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pb-4">
                        <div className="space-y-4">
                          {/* Specifications */}
                          {product.specifications && Object.keys(product.specifications).length > 0 && (
                            <div>
                              <h4 className="text-sm font-medium mb-3">Specifications</h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {Object.entries(product.specifications).map(([key, value]) => {
                                  const Icon = getSpecIcon(key);
                                  return (
                                    <div
                                      key={key}
                                      className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg"
                                    >
                                      <Icon className="w-4 h-4 text-muted-foreground mt-0.5" />
                                      <div>
                                        <p className="text-xs text-muted-foreground capitalize">
                                          {key.replace(/_/g, " ")}
                                        </p>
                                        <p className="text-sm font-medium">{value}</p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Pricing Breakdown */}
                          <div>
                            <h4 className="text-sm font-medium mb-3">Pricing Breakdown</h4>
                            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">List Price (MSRP)</span>
                                <span className="line-through text-muted-foreground">
                                  {formatPrice(product.msrp)}
                                </span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Your Price</span>
                                <span className="font-medium">{formatPrice(product.price)}</span>
                              </div>
                              <div className="flex justify-between text-sm text-emerald-600">
                                <span>Savings</span>
                                <span className="font-medium">{formatPrice(savings)}</span>
                              </div>
                              <Separator className="my-2" />
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Quantity</span>
                                <span>{quantity}</span>
                              </div>
                              <div className="flex justify-between font-bold">
                                <span>Line Total</span>
                                <span className={isExpired ? "text-muted-foreground" : "text-primary"}>
                                  {formatPrice(product.price * quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>

            {/* Quote Summary */}
            <Card className="bg-muted/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quote Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatPrice(quote.total_amount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Estimated Tax</span>
                  <span className="text-muted-foreground">Calculated at checkout</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-muted-foreground">TBD</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className={isExpired ? "text-muted-foreground line-through" : "text-primary"}>
                    {formatPrice(quote.total_amount)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            {quote.notes && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{quote.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>

        {/* Action Buttons - Fixed at bottom, always visible */}
        <div className="border-t p-4 flex flex-wrap gap-2 justify-between bg-background flex-shrink-0">
          <div className="flex gap-2">
            {onStageChange && !isExpired && (
              <StageChangeDropdown
                currentStage={quote.stage}
                onStageChange={onStageChange}
              />
            )}
            {/* Continue Conversation Button */}
            {conversationId && onContinueConversation && !isExpired && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleContinueConversation}
                disabled={isLoadingConversation}
                className="border-primary/30 hover:border-primary hover:bg-primary/5"
              >
                {isLoadingConversation ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <MessageCircle className="w-4 h-4 mr-2" />
                )}
                Continue Conversation
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {isExpired ? (
              <Button
                className="bg-gradient-hero"
                onClick={() => onRequestNewQuote?.(quote)}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Request New Quote
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={handleEditQuote}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Quote
                </Button>
                <Button variant="outline" size="sm" onClick={() => onGenerateBusinessCase(quote)}>
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Business Case
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
                <Button variant="outline" size="sm" onClick={handleEmailQuote}>
                  <Mail className="w-4 h-4 mr-2" />
                  Email Quote
                </Button>
                {quote.stage === "procure" ? (
                  <Button size="sm" variant="secondary" disabled>
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    PO Submitted
                  </Button>
                ) : (
                  <Button 
                    size="sm" 
                    className="bg-gradient-hero" 
                    onClick={handleSubmitPO}
                    disabled={isSubmittingPO}
                  >
                    {isSubmittingPO ? (
                      <>
                        <div className="w-4 h-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Submit PO
                      </>
                    )}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>

      <WorkflowProgressModal
        open={showWorkflowModal}
        onClose={() => setShowWorkflowModal(false)}
        workflow={workflowResult}
        onComplete={handleWorkflowComplete}
      />
    </Dialog>
  );
};
