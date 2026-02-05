import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/types";
import { Header } from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, GitCompare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { QuoteDetailModal } from "@/components/QuoteDetailModal";
import { BoBoChat } from "@/components/BoBoChat";
import { QuoteCard } from "@/components/QuoteCard";
import { StageFilter, SortOption, getFilteredQuotes, getSortedQuotes } from "@/components/QuoteFilters";
import { QuoteStage, StageHistoryEntry } from "@/components/QuoteLifecycle";
import { QuoteComparisonModal } from "@/components/QuoteComparisonModal";
import { useQuoteComparison } from "@/hooks/useQuoteComparison";
import { BoBoSearchBar } from "@/components/BoBoSearchBar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUpDown, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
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
  expiration_period_days: number;
  is_renewal: boolean;
  original_quote_id: string | null;
  renewal_date: string | null;
  budget_cycle: string | null;
  project_id: string | null;
  project_name?: string | null;
}

const Quotes = () => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [businessCasePrompt, setBusinessCasePrompt] = useState<string | null>(null);
  
  // Conversation continuation state
  const [chatConversationId, setChatConversationId] = useState<string | null>(null);
  const [chatContinuationQuoteId, setChatContinuationQuoteId] = useState<string | null>(null);
  
  // Filter and sort state
  const [activeFilter, setActiveFilter] = useState<StageFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("expires_at");
  const [searchQuery, setSearchQuery] = useState("");
  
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
  
  const navigate = useNavigate();
  const { toast } = useToast();

  // Get the selected quotes for comparison
  const selectedQuotesForComparison = useMemo(() => {
    return quotes.filter(q => selectedQuoteIds.includes(q.id));
  }, [quotes, selectedQuoteIds]);

  useEffect(() => {
    fetchQuotes();
    // Check for expired quotes every minute
    const interval = setInterval(checkExpiredQuotes, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchQuotes = async () => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    // Fetch quotes with project info
    const { data, error } = await supabase
      .from("quotes")
      .select("*, projects:project_id(name)")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching quotes:", error);
      toast({
        title: "Error",
        description: "Failed to load quotes.",
        variant: "destructive",
      });
    } else {
      // Map project name from joined table
      const quotesData = (data || []).map((q: any) => ({
        ...q,
        project_name: q.projects?.name || null,
      })) as Quote[];
      setQuotes(quotesData);
      // Check for expired quotes on load
      checkAndUpdateExpiredQuotes(quotesData);
    }
    setLoading(false);
  };

  const checkExpiredQuotes = async () => {
    const now = new Date();
    const expiredQuotes = quotes.filter((q) => {
      if (q.stage === "expired" || q.stage === "procure") return false;
      return new Date(q.expires_at) < now;
    });

    for (const quote of expiredQuotes) {
      await updateQuoteStage(quote.id, "expired", "Quote automatically expired");
    }
  };

  const checkAndUpdateExpiredQuotes = async (quotesData: Quote[]) => {
    const now = new Date();
    const expiredQuotes = quotesData.filter((q) => {
      if (q.stage === "expired" || q.stage === "procure") return false;
      return new Date(q.expires_at) < now;
    });

    for (const quote of expiredQuotes) {
      await updateQuoteStage(quote.id, "expired", "Quote automatically expired");
    }
  };

  const updateQuoteStage = async (quoteId: string, newStage: QuoteStage, note?: string) => {
    const quote = quotes.find((q) => q.id === quoteId);
    if (!quote) return;

    const newHistoryEntry: StageHistoryEntry = {
      stage: newStage,
      changedAt: new Date().toISOString(),
      note,
    };

    const updatedHistory = [...(quote.stage_history || []), newHistoryEntry];

    // If moving to procure stage, extend expiration by 60 days
    let updatedExpiresAt = quote.expires_at;
    if (newStage === "procure") {
      const newExpDate = new Date();
      newExpDate.setDate(newExpDate.getDate() + 60);
      updatedExpiresAt = newExpDate.toISOString();
    }

    const { error } = await supabase
      .from("quotes")
      .update({
        stage: newStage,
        stage_history: updatedHistory as unknown as Json,
        expires_at: updatedExpiresAt,
      })
      .eq("id", quoteId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update quote stage.",
        variant: "destructive",
      });
    } else {
      setQuotes((prev) =>
        prev.map((q) =>
          q.id === quoteId
            ? { ...q, stage: newStage, stage_history: updatedHistory, expires_at: updatedExpiresAt }
            : q
        )
      );
      
      // Update selectedQuote if it's the one being modified
      if (selectedQuote?.id === quoteId) {
        setSelectedQuote((prev) =>
          prev ? { ...prev, stage: newStage, stage_history: updatedHistory, expires_at: updatedExpiresAt } : null
        );
      }

      toast({
        title: "Status Updated",
        description: `Quote moved to ${newStage.charAt(0).toUpperCase() + newStage.slice(1)}`,
      });
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string, quoteNumber: string) => {
    e.stopPropagation();
    const { error } = await supabase.from("quotes").delete().eq("id", id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete quote.",
        variant: "destructive",
      });
    } else {
      setQuotes((prev) => prev.filter((q) => q.id !== id));
      toast({
        title: "Quote deleted",
        description: `Quote ${quoteNumber} has been removed.`,
      });
    }
  };

  const handleGenerateBusinessCase = (quote: Quote) => {
    const product = quote.products[0];
    if (product) {
      const prompt = `Please generate a business case for the ${product.name}. Include:
1. Executive summary
2. Cost-benefit analysis (comparing the $${product.price} price vs $${product.msrp} MSRP)
3. ROI projection
4. Implementation timeline
5. Risk assessment`;
      setBusinessCasePrompt(prompt);
      setSelectedQuote(null);
      setShowChat(true);
    }
  };

  const handleRequestNewQuote = (quote: Quote) => {
    const productNames = quote.products.map((p) => p.name).join(", ");
    const prompt = `I need a new quote for the same products as my expired quote ${quote.quote_number}. The products were: ${productNames}. Please provide an updated quote with current pricing.`;
    setBusinessCasePrompt(prompt);
    setSelectedQuote(null);
    setShowChat(true);
  };

  // Filter and sort quotes with enhanced search
  const filteredAndSortedQuotes = useMemo(() => {
    let result = quotes;

    // Enhanced search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      
      // Check for status-based searches
      const statusMappings: Record<string, QuoteStage[]> = {
        'active': ['received', 'evaluating', 'validated'],
        'draft': ['received'],
        'approval': ['approval'],
        'awaiting': ['approval'],
        'pending': ['approval'],
        'procure': ['procure'],
        'ready': ['procure'],
        'purchase': ['procure'],
        'expired': ['expired'],
        'expiring': ['received', 'evaluating', 'validated', 'approval'], // will check date too
      };

      // Check for tier/category
      const tierMappings: Record<string, string> = {
        'affordable': 'Affordable',
        'budget': 'Affordable',
        'cheap': 'Affordable',
        'standard': 'Standard',
        'mid': 'Standard',
        'premium': 'Premium',
        'high-end': 'Premium',
        'expensive': 'Premium',
      };

      // Check for price filter
      const underPriceMatch = query.match(/under\s*([\d,]+)/);
      const overPriceMatch = query.match(/over\s*([\d,]+)/);

      let isStatusSearch = false;
      let isTierSearch = false;
      let isPriceSearch = false;

      // Status filter
      for (const [keyword, stages] of Object.entries(statusMappings)) {
        if (query.includes(keyword)) {
          if (keyword === 'expiring') {
            // Filter quotes expiring within 7 days
            const sevenDaysFromNow = new Date();
            sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
            result = result.filter(q => 
              stages.includes(q.stage) && 
              new Date(q.expires_at) <= sevenDaysFromNow &&
              new Date(q.expires_at) > new Date()
            );
          } else {
            result = result.filter(q => stages.includes(q.stage));
          }
          isStatusSearch = true;
          break;
        }
      }

      // Tier filter
      if (!isStatusSearch) {
        for (const [keyword, tier] of Object.entries(tierMappings)) {
          if (query.includes(keyword)) {
            result = result.filter(q => 
              q.notes?.includes(tier) || 
              q.products.some(p => p.tier === tier)
            );
            isTierSearch = true;
            break;
          }
        }
      }

      // Price filter
      if (underPriceMatch) {
        const maxPrice = parseInt(underPriceMatch[1].replace(/,/g, ''));
        result = result.filter(q => q.total_amount <= maxPrice);
        isPriceSearch = true;
      } else if (overPriceMatch) {
        const minPrice = parseInt(overPriceMatch[1].replace(/,/g, ''));
        result = result.filter(q => q.total_amount >= minPrice);
        isPriceSearch = true;
      }

      // If not a special search, do text search
      if (!isStatusSearch && !isTierSearch && !isPriceSearch) {
        result = result.filter((q) => {
          // Search in quote number
          if (q.quote_number.toLowerCase().includes(query)) return true;
          
          // Search in product names (includes vendor names like Dell, Lenovo, etc.)
          if (q.products.some((p) => p.name.toLowerCase().includes(query))) return true;
          
          // Search in notes
          if (q.notes?.toLowerCase().includes(query)) return true;
          
          // Search in project name
          if (q.project_name?.toLowerCase().includes(query)) return true;
          
          return false;
        });
      }
    }

    // Stage filter from buttons (only apply if not overridden by search)
    if (activeFilter !== 'all' && !searchQuery.trim()) {
      result = getFilteredQuotes(result, activeFilter);
    }

    // Sort
    result = getSortedQuotes(result, sortBy);

    return result;
  }, [quotes, searchQuery, activeFilter, sortBy]);

  // Calculate counts for filter badges
  const quoteCounts = useMemo(() => {
    const activeStages: QuoteStage[] = ["received", "evaluating", "validated", "approval", "procure"];
    return {
      all: quotes.length,
      active: quotes.filter((q) => activeStages.includes(q.stage)).length,
      awaiting_approval: quotes.filter((q) => q.stage === "approval").length,
      ready_to_purchase: quotes.filter((q) => q.stage === "procure").length,
      expired: quotes.filter((q) => q.stage === "expired").length,
      renewals: quotes.filter((q) => q.is_renewal).length,
    };
  }, [quotes]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">My Quotes</h1>
                <p className="text-muted-foreground">
                  {quotes.length} saved quote{quotes.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
            
            {/* Compare Mode Button */}
            {quotes.length >= 2 && (
              <Button 
                variant={compareMode ? "default" : "outline"} 
                onClick={toggleCompareMode}
                className="gap-2"
              >
                <GitCompare className="w-4 h-4" />
                {compareMode ? "Cancel Compare" : "Compare Quotes"}
              </Button>
            )}
          </div>

          {/* Compare Mode Notice */}
          {compareMode && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <GitCompare className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-medium text-primary">
                      {selectionCount === 0 && "Select 2 quotes to compare"}
                      {selectionCount === 1 && "Select 1 more quote to compare"}
                      {selectionCount === 2 && "Ready to compare!"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Click on quotes or use the checkboxes to select
                    </p>
                  </div>
                </div>
                {canCompare && (
                  <Button onClick={openComparison} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <GitCompare className="w-4 h-4" />
                    Compare Selected ({selectionCount})
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* BoBo Search Bar */}
          <BoBoSearchBar
            placeholder="Ask BoBo to find quotes... (e.g., 'show Dell quotes', 'find laptops')"
            onSearch={setSearchQuery}
          />

          {/* Filter Buttons */}
          {quotes.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {([
                  { key: "all" as StageFilter, label: "All Quotes" },
                  { key: "active" as StageFilter, label: "Active" },
                  { key: "awaiting_approval" as StageFilter, label: "Awaiting Approval" },
                  { key: "ready_to_purchase" as StageFilter, label: "Ready to Purchase" },
                  { key: "expired" as StageFilter, label: "Expired" },
                  { key: "renewals" as StageFilter, label: "Renewals", icon: RefreshCw },
                ]).map((filter) => {
                  const count = quoteCounts[filter.key];
                  const isActive = activeFilter === filter.key;
                  return (
                    <Button
                      key={filter.key}
                      variant={isActive ? "default" : "outline"}
                      size="sm"
                      onClick={() => setActiveFilter(filter.key)}
                      className={cn(
                        "gap-1.5",
                        isActive && "bg-gradient-hero border-0"
                      )}
                    >
                      {filter.icon && <filter.icon className="w-3 h-3" />}
                      {filter.label}
                      {count > 0 && (
                        <Badge
                          variant="secondary"
                          className={cn(
                            "ml-1 h-5 min-w-5 px-1.5 text-xs",
                            isActive ? "bg-white/20 text-white" : "bg-muted"
                          )}
                        >
                          {count}
                        </Badge>
                      )}
                    </Button>
                  );
                })}
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-2">
                <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Sort by:</span>
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expires_at">Expiration Date</SelectItem>
                    <SelectItem value="created_at">Created Date</SelectItem>
                    <SelectItem value="total_amount">Total Amount</SelectItem>
                    <SelectItem value="stage">Stage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Quotes List */}
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : quotes.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No quotes saved yet.</p>
                <Button onClick={() => navigate("/dashboard")}>
                  Chat with BoBo to get recommendations
                </Button>
              </CardContent>
            </Card>
          ) : filteredAndSortedQuotes.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No quotes match your filters.</p>
                <Button variant="outline" onClick={() => setActiveFilter("all")}>
                  Clear Filters
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredAndSortedQuotes.map((quote) => (
                <QuoteCard
                  key={quote.id}
                  quote={quote}
                  onView={() => !compareMode && setSelectedQuote(quote)}
                  onDelete={(e) => handleDelete(e, quote.id, quote.quote_number)}
                  onStageChange={(stage, note) => updateQuoteStage(quote.id, stage, note)}
                  onProjectChange={fetchQuotes}
                  compareMode={compareMode}
                  isSelected={isQuoteSelected(quote.id)}
                  onToggleSelect={toggleQuoteSelection}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quote Detail Modal */}
      <QuoteDetailModal
        quote={selectedQuote}
        open={!!selectedQuote}
        onClose={() => setSelectedQuote(null)}
        onGenerateBusinessCase={handleGenerateBusinessCase}
        onStageChange={(stage, note) =>
          selectedQuote && updateQuoteStage(selectedQuote.id, stage, note)
        }
        onRequestNewQuote={handleRequestNewQuote}
        onContinueConversation={(quoteId, conversationId) => {
          // Store context and open BoBo inline
          setChatConversationId(conversationId);
          setChatContinuationQuoteId(quoteId);
          setSelectedQuote(null);
          setShowChat(true);
        }}
      />

      {/* Quote Comparison Modal */}
      <QuoteComparisonModal
        quotes={selectedQuotesForComparison}
        open={showComparison}
        onClose={closeComparison}
      />

      {/* BoBo Chat for Business Case Generation or Conversation Continuation */}
      {showChat && (
        <BoBoChat 
          onClose={() => {
            setShowChat(false);
            setChatConversationId(null);
            setChatContinuationQuoteId(null);
          }}
          initialConversationId={chatConversationId}
          continuationQuoteId={chatContinuationQuoteId}
          onCloseReturnToQuote={(quoteId) => {
            setShowChat(false);
            setChatConversationId(null);
            setChatContinuationQuoteId(null);
            // Find and reopen the quote
            const quoteToReopen = quotes.find(q => q.id === quoteId);
            if (quoteToReopen) {
              setSelectedQuote(quoteToReopen);
            }
          }}
        />
      )}
    </div>
  );
};

export default Quotes;
