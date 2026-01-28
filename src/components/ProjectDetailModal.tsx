import { useState, useEffect, useMemo } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProjectStatusBadge, ProjectStatus, projectStatusConfig } from "@/components/ProjectStatusBadge";
import { StageBadge } from "@/components/QuoteLifecycle";
import { Project } from "@/components/ProjectCard";
import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { QuoteDetailModal } from "@/components/QuoteDetailModal";
import { BusinessCaseDetailModal } from "@/components/BusinessCaseDetailModal";
import { QuoteComparisonModal } from "@/components/QuoteComparisonModal";
import { useQuoteComparison } from "@/hooks/useQuoteComparison";
import {
  MessageSquare,
  FileText,
  Calendar,
  Building,
  DollarSign,
  Target,
  Clock,
  ArrowLeft,
  TrendingUp,
  ExternalLink,
  ChevronRight,
  ShoppingCart,
  GitCompare,
} from "lucide-react";

import { QuoteStage, StageHistoryEntry } from "@/components/QuoteLifecycle";

interface Conversation {
  id: string;
  created_at: string;
  updated_at: string | null;
  messages: unknown;
}

interface QuoteProduct {
  name?: string;
  price?: number;
  msrp?: number;
  tier?: string;
  specifications?: Record<string, string>;
}

interface ProjectQuote {
  id: string;
  quote_number: string;
  products: QuoteProduct[] | null;
  total_amount: number;
  stage: QuoteStage;
  expires_at: string;
  created_at: string;
  status: string;
  notes: string | null;
  stage_history: StageHistoryEntry[];
  is_renewal?: boolean;
  budget_cycle?: string | null;
}

interface BusinessCase {
  id: string;
  project_name: string;
  status: string;
  total_investment: number;
  annual_savings: number;
  roi_percentage: number;
  payback_period: number | null;
  executive_summary: string | null;
  current_situation: string | null;
  proposed_solution: string | null;
  productivity_improvements: string | null;
  risk_mitigation: string | null;
  competitive_advantage: string | null;
  related_quote_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ProjectDetailModalProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectUpdated: () => void;
  onOpenConversation?: (conversationId: string) => void;
}

export const ProjectDetailModal = ({
  project,
  open,
  onOpenChange,
  onProjectUpdated,
  onOpenConversation,
}: ProjectDetailModalProps) => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [quotes, setQuotes] = useState<ProjectQuote[]>([]);
  const [businessCases, setBusinessCases] = useState<BusinessCase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Quote detail modal state
  const [selectedQuote, setSelectedQuote] = useState<ProjectQuote | null>(null);
  const [quoteDetailOpen, setQuoteDetailOpen] = useState(false);

  // Business case detail modal state
  const [selectedBusinessCase, setSelectedBusinessCase] = useState<BusinessCase | null>(null);
  const [businessCaseDetailOpen, setBusinessCaseDetailOpen] = useState(false);

  // Submit PO state
  const [submittingPOId, setSubmittingPOId] = useState<string | null>(null);

  // Quote comparison
  const {
    compareMode,
    selectedQuoteIds,
    showComparison,
    canCompare,
    selectionCount,
    toggleCompareMode,
    toggleQuoteSelection,
    openComparison,
    closeComparison,
    isQuoteSelected,
  } = useQuoteComparison();

  // Get selected quotes for comparison
  const selectedQuotesForComparison = useMemo(() => {
    return quotes.filter(q => selectedQuoteIds.includes(q.id)).map(q => ({
      ...q,
      products: q.products || [],
      is_renewal: q.is_renewal ?? false,
      budget_cycle: q.budget_cycle ?? null,
    }));
  }, [quotes, selectedQuoteIds]);

  useEffect(() => {
    if (project && open) {
      fetchProjectData();
    }
  }, [project, open]);

  const fetchProjectData = async () => {
    if (!project) return;
    setIsLoading(true);

    try {
      const [conversationsResult, quotesResult, businessCasesResult] = await Promise.all([
        supabase
          .from("conversations")
          .select("*")
          .eq("project_id", project.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("quotes")
          .select("*")
          .eq("project_id", project.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("business_cases")
          .select("*")
          .eq("project_id", project.id)
          .order("created_at", { ascending: false }),
      ]);

      if (conversationsResult.error) throw conversationsResult.error;
      if (quotesResult.error) throw quotesResult.error;
      if (businessCasesResult.error) throw businessCasesResult.error;

      setConversations((conversationsResult.data || []) as Conversation[]);
      setQuotes((quotesResult.data || []) as unknown as ProjectQuote[]);
      setBusinessCases((businessCasesResult.data || []) as BusinessCase[]);
    } catch (error) {
      console.error("Error fetching project data:", error);
      toast.error("Failed to load project details");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: ProjectStatus) => {
    if (!project) return;
    setIsUpdatingStatus(true);

    try {
      const statusHistoryEntry = {
        status: newStatus,
        changedAt: new Date().toISOString(),
      };

      const currentHistory = Array.isArray(project.status_history) ? project.status_history : [];

      const { error } = await supabase
        .from("projects")
        .update({
          status: newStatus,
          status_history: [...currentHistory, statusHistoryEntry] as unknown as Json,
        })
        .eq("id", project.id);

      if (error) throw error;

      toast.success(`Project status updated to ${projectStatusConfig[newStatus].label}`);
      onProjectUpdated();
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleOpenConversation = (conversationId: string) => {
    if (onOpenConversation) {
      onOpenConversation(conversationId);
      onOpenChange(false);
    } else {
      // Fallback: navigate to dashboard with chat open
      toast.info("Opening conversation in BoBo...");
      onOpenChange(false);
    }
  };

  const handleOpenQuote = (quote: ProjectQuote) => {
    setSelectedQuote(quote);
    setQuoteDetailOpen(true);
  };

  const handleOpenBusinessCase = (bc: BusinessCase) => {
    setSelectedBusinessCase(bc);
    setBusinessCaseDetailOpen(true);
  };

  const handleGenerateBusinessCase = () => {
    setQuoteDetailOpen(false);
    toast.info("Open BoBo to generate a business case for this quote.");
  };

  const handleSubmitPO = async (quote: ProjectQuote, e: React.MouseEvent) => {
    e.stopPropagation();
    setSubmittingPOId(quote.id);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const poNumber = `PO-${quote.quote_number.replace('NXT-', '')}`;

      const { error: poError } = await supabase
        .from('purchase_orders')
        .insert({
          quote_id: quote.id,
          user_id: user.id,
          project_id: project?.id,
          po_number: poNumber,
          status: 'pending_submission',
          total_amount: quote.total_amount,
          vendor: 'Arrow Electronics',
          submitted_at: new Date().toISOString()
        });

      if (poError) throw poError;

      // Update quote stage
      const { error: updateError } = await supabase
        .from('quotes')
        .update({ stage: 'procure' })
        .eq('id', quote.id);

      if (updateError) throw updateError;

      toast.success(`PO ${poNumber} submitted successfully!`);
      fetchProjectData();
    } catch (error) {
      console.error('Error submitting PO:', error);
      toast.error(error instanceof Error ? error.message : "Failed to submit PO");
    } finally {
      setSubmittingPOId(null);
    }
  };

  const handleQuoteStageChange = async (quoteId: string, newStage: QuoteStage, note?: string) => {
    try {
      const quote = quotes.find(q => q.id === quoteId);
      if (!quote) return;

      const newHistoryEntry: StageHistoryEntry = {
        stage: newStage,
        changedAt: new Date().toISOString(),
        note,
      };

      const updatedHistory = [...(quote.stage_history || []), newHistoryEntry];

      const { error } = await supabase
        .from('quotes')
        .update({
          stage: newStage,
          stage_history: updatedHistory as unknown as Json,
        })
        .eq('id', quoteId);

      if (error) throw error;

      toast.success(`Quote stage updated to ${newStage}`);
      fetchProjectData();
    } catch (error) {
      console.error('Error updating quote stage:', error);
      toast.error("Failed to update quote stage");
    }
  };

  if (!project) return null;

  const totalCost = quotes.reduce((sum, q) => sum + (q.total_amount || 0), 0);
  const budgetAllocated = project.budget_allocated || 0;
  const budgetRemaining = budgetAllocated - totalCost;
  const budgetUsagePercent = budgetAllocated > 0 ? Math.min(100, (totalCost / budgetAllocated) * 100) : 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getExpirationDays = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diffTime = expires.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="space-y-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Projects
              </Button>
              <div className="flex items-center gap-2">
                <Select
                  value={project.status}
                  onValueChange={(value) => handleStatusChange(value as ProjectStatus)}
                  disabled={isUpdatingStatus}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(projectStatusConfig).map(([key, config]) => (
                      <SelectItem key={key} value={key}>
                        <div className="flex items-center gap-2">
                          <config.icon className="h-4 w-4" />
                          {config.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <div className="flex items-start gap-3">
                <ProjectStatusBadge status={project.status} />
                <div className="flex-1">
                  <DialogTitle className="text-2xl">{project.name}</DialogTitle>
                  {project.description && (
                    <p className="text-muted-foreground mt-1">{project.description}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              {budgetAllocated > 0 && (
                <>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Budget</p>
                    <p className="font-semibold">{formatCurrency(budgetAllocated)}</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Spent</p>
                    <p className="font-semibold">{formatCurrency(totalCost)}</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Remaining</p>
                    <p className={`font-semibold ${budgetRemaining < 0 ? "text-destructive" : ""}`}>
                      {formatCurrency(budgetRemaining)}
                    </p>
                  </div>
                </>
              )}
              {project.target_date && (
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">Target Date</p>
                  <p className="font-semibold">{format(new Date(project.target_date), "MMM d, yyyy")}</p>
                </div>
              )}
            </div>

            {/* Tags */}
            {project.tags && project.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {project.department && (
                  <Badge variant="outline" className="text-xs gap-1">
                    <Building className="h-3 w-3" />
                    {project.department}
                  </Badge>
                )}
              </div>
            )}
          </DialogHeader>

          <Separator />

          <Tabs defaultValue="overview" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="items">
                Conversations & Quotes ({conversations.length + quotes.length + businessCases.length})
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="flex-1">
              <TabsContent value="overview" className="p-4 space-y-6">
                {/* Budget Chart */}
                {budgetAllocated > 0 && (
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Budget Tracking
                      </h4>
                      <Progress value={budgetUsagePercent} className="h-3" />
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{Math.round(budgetUsagePercent)}% used</span>
                        <span>{formatCurrency(budgetRemaining)} remaining</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Stats */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <MessageSquare className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-2xl font-bold">{conversations.length}</p>
                      <p className="text-xs text-muted-foreground">Conversations</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <FileText className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-2xl font-bold">{quotes.length}</p>
                      <p className="text-xs text-muted-foreground">Quotes</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <TrendingUp className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-2xl font-bold">{businessCases.length}</p>
                      <p className="text-xs text-muted-foreground">Business Cases</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <Target className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-2xl font-bold">{formatCurrency(totalCost)}</p>
                      <p className="text-xs text-muted-foreground">Total Cost</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <Clock className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm font-medium">
                        {formatDistanceToNow(new Date(project.created_at), { addSuffix: true })}
                      </p>
                      <p className="text-xs text-muted-foreground">Created</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Empty State */}
                {conversations.length === 0 && quotes.length === 0 && businessCases.length === 0 && (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h4 className="font-medium mb-2">No items yet</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        Start adding conversations and quotes to this project.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="items" className="p-4">
                <div className="space-y-6">
                  {/* Conversations */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Conversations ({conversations.length})
                    </h4>
                    {conversations.length === 0 ? (
                      <Card>
                        <CardContent className="p-4 text-center text-muted-foreground text-sm">
                          No conversations linked
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid gap-2">
                        {conversations.map((conv) => (
                          <Card
                            key={conv.id}
                            className="cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => handleOpenConversation(conv.id)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                    <MessageSquare className="h-5 w-5 text-primary" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-sm">
                                      Chat from {format(new Date(conv.created_at), "MMM d, yyyy")}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      {Array.isArray(conv.messages) ? conv.messages.length : 0} messages • {formatDistanceToNow(new Date(conv.updated_at || conv.created_at), { addSuffix: true })}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button variant="ghost" size="sm" className="gap-1 text-xs">
                                    View Conversation
                                    <ChevronRight className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quotes */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Quotes ({quotes.length})
                      </h4>
                      {quotes.length >= 2 && (
                        <Button
                          variant={compareMode ? "default" : "outline"}
                          size="sm"
                          onClick={toggleCompareMode}
                          className="gap-1"
                        >
                          <GitCompare className="h-3 w-3" />
                          {compareMode ? "Cancel" : "Compare"}
                        </Button>
                      )}
                    </div>
                    
                    {/* Compare notice */}
                    {compareMode && (
                      <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex items-center justify-between">
                        <span className="text-sm text-primary font-medium">
                          {selectionCount === 0 && "Select 2 quotes"}
                          {selectionCount === 1 && "Select 1 more"}
                          {selectionCount === 2 && "Ready!"}
                        </span>
                        {canCompare && (
                          <Button size="sm" onClick={openComparison} className="gap-1">
                            <GitCompare className="h-3 w-3" />
                            Compare
                          </Button>
                        )}
                      </div>
                    )}
                    {quotes.length === 0 ? (
                      <Card>
                        <CardContent className="p-4 text-center text-muted-foreground text-sm">
                          No quotes linked
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid gap-2">
                        {quotes.map((quote) => {
                          const products = quote.products || [];
                          const productName = products[0]?.name || "Quote";
                          const expirationDays = getExpirationDays(quote.expires_at);
                          const isSubmitting = submittingPOId === quote.id;
                          const isProcured = quote.stage === 'procure';

                          return (
                            <Card
                              key={quote.id}
                              className={`cursor-pointer hover:bg-muted/50 transition-colors ${
                                compareMode && isQuoteSelected(quote.id) ? "ring-2 ring-primary bg-primary/5" : ""
                              }`}
                              onClick={() => {
                                if (compareMode) {
                                  toggleQuoteSelection(quote.id);
                                } else {
                                  handleOpenQuote(quote);
                                }
                              }}
                            >
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    {/* Checkbox in compare mode */}
                                    {compareMode && (
                                      <Checkbox
                                        checked={isQuoteSelected(quote.id)}
                                        onCheckedChange={() => toggleQuoteSelection(quote.id)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="h-5 w-5 flex-shrink-0"
                                      />
                                    )}
                                    <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center flex-shrink-0">
                                      <FileText className="h-5 w-5 text-blue-500" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-medium text-sm truncate">{productName}</p>
                                      <p className="text-xs text-muted-foreground mt-0.5">
                                        {quote.quote_number} • {formatCurrency(quote.total_amount)}
                                        {expirationDays > 0 && ` • Expires in ${expirationDays} days`}
                                        {expirationDays <= 0 && ` • Expired`}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                                    <StageBadge stage={quote.stage} size="sm" />
                                    <Button variant="ghost" size="sm" className="gap-1 text-xs">
                                      View Quote
                                      <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    {isProcured ? (
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        disabled
                                        className="gap-1 text-xs"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <ShoppingCart className="h-3 w-3" />
                                        PO Sent
                                      </Button>
                                    ) : (
                                      <Button
                                        size="sm"
                                        className="gap-1 text-xs bg-primary hover:bg-primary/90"
                                        disabled={isSubmitting || expirationDays <= 0}
                                        onClick={(e) => handleSubmitPO(quote, e)}
                                      >
                                        {isSubmitting ? (
                                          <>
                                            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Submitting...
                                          </>
                                        ) : (
                                          <>
                                            <ShoppingCart className="h-3 w-3" />
                                            Submit PO
                                          </>
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Business Cases */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Business Cases ({businessCases.length})
                    </h4>
                    {businessCases.length === 0 ? (
                      <Card>
                        <CardContent className="p-4 text-center text-muted-foreground text-sm">
                          No business cases linked
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid gap-2">
                        {businessCases.map((bc) => (
                          <Card
                            key={bc.id}
                            className="cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => handleOpenBusinessCase(bc)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center">
                                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-medium text-sm truncate">{bc.project_name}</p>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      ROI: {bc.roi_percentage.toFixed(0)}% • Investment: {formatCurrency(bc.total_investment)}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className={
                                      bc.status === "approved"
                                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                        : bc.status === "submitted"
                                        ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
                                        : "bg-muted text-muted-foreground"
                                    }
                                  >
                                    {bc.status.charAt(0).toUpperCase() + bc.status.slice(1)}
                                  </Badge>
                                  <Button variant="ghost" size="sm" className="gap-1 text-xs">
                                    View Details
                                    <ChevronRight className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Quote Detail Modal */}
      <QuoteDetailModal
        quote={selectedQuote ? {
          ...selectedQuote,
          products: (selectedQuote.products || []).map(p => ({
            name: p.name || '',
            price: p.price || 0,
            msrp: p.msrp || 0,
            tier: p.tier || 'standard',
            specifications: p.specifications,
          })),
          is_renewal: selectedQuote.is_renewal ?? false,
          budget_cycle: selectedQuote.budget_cycle ?? null,
        } : null}
        open={quoteDetailOpen}
        onClose={() => {
          setQuoteDetailOpen(false);
          setSelectedQuote(null);
        }}
        onGenerateBusinessCase={() => handleGenerateBusinessCase()}
        onStageChange={(stage, note) => {
          if (selectedQuote) {
            handleQuoteStageChange(selectedQuote.id, stage, note);
          }
        }}
      />

      {/* Business Case Detail Modal */}
      <BusinessCaseDetailModal
        businessCase={selectedBusinessCase}
        open={businessCaseDetailOpen}
        onClose={() => {
          setBusinessCaseDetailOpen(false);
          setSelectedBusinessCase(null);
        }}
      />

      {/* Quote Comparison Modal */}
      <QuoteComparisonModal
        quotes={selectedQuotesForComparison}
        open={showComparison}
        onClose={closeComparison}
      />
    </>
  );
};