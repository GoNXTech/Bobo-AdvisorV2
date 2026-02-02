import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Trash2,
  FileText,
  Calendar,
  TrendingUp,
  DollarSign,
  Download,
  Eye,
  Filter,
  Plus,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { BusinessCaseDetailModal } from "@/components/BusinessCaseDetailModal";
import { CreateBusinessCaseModal } from "@/components/CreateBusinessCaseModal";
import { BoBoSearchBar } from "@/components/BoBoSearchBar";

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

const statusConfig: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className: "bg-muted text-muted-foreground",
  },
  submitted: {
    label: "Submitted",
    className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-500/10 text-red-600 border-red-500/20",
  },
};

const BusinessCases = () => {
  const [businessCases, setBusinessCases] = useState<BusinessCase[]>([]);
  const [filteredCases, setFilteredCases] = useState<BusinessCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [selectedCase, setSelectedCase] = useState<BusinessCase | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchBusinessCases();
  }, []);

  useEffect(() => {
    filterAndSortCases();
  }, [businessCases, searchQuery, statusFilter, sortBy]);

  const fetchBusinessCases = async () => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    const { data, error } = await supabase
      .from("business_cases")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching business cases:", error);
      toast({
        title: "Error",
        description: "Failed to load business cases.",
        variant: "destructive",
      });
    } else {
      setBusinessCases((data as BusinessCase[]) || []);
    }
    setLoading(false);
  };

  const filterAndSortCases = useCallback(() => {
    let result = [...businessCases];

    // Enhanced search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();

      // Status-based searches
      const statusMappings: Record<string, string> = {
        'draft': 'draft',
        'submitted': 'submitted',
        'approved': 'approved',
        'rejected': 'rejected',
        'review': 'in_review',
      };

      // Check for high ROI search
      const hasHighRoi = query.includes('high roi') || query.includes('best roi');
      
      // Check for price/investment filters
      const underPriceMatch = query.match(/under\s*([\d,]+)/);
      const overPriceMatch = query.match(/over\s*([\d,]+)/);

      let isSpecialSearch = false;

      // High ROI filter
      if (hasHighRoi) {
        result = result.filter((bc) => bc.roi_percentage >= 50);
        isSpecialSearch = true;
      }

      // Status filter from search
      if (!isSpecialSearch) {
        for (const [keyword, status] of Object.entries(statusMappings)) {
          if (query.includes(keyword)) {
            result = result.filter((bc) => bc.status === status);
            isSpecialSearch = true;
            break;
          }
        }
      }

      // Price filter
      if (underPriceMatch) {
        const maxPrice = parseInt(underPriceMatch[1].replace(/,/g, ''));
        result = result.filter((bc) => bc.total_investment <= maxPrice);
        isSpecialSearch = true;
      } else if (overPriceMatch) {
        const minPrice = parseInt(overPriceMatch[1].replace(/,/g, ''));
        result = result.filter((bc) => bc.total_investment >= minPrice);
        isSpecialSearch = true;
      }

      // If not a special search, do text search
      if (!isSpecialSearch) {
        result = result.filter((bc) =>
          bc.project_name.toLowerCase().includes(query) ||
          bc.executive_summary?.toLowerCase().includes(query) ||
          bc.proposed_solution?.toLowerCase().includes(query)
        );
      }
    }

    // Filter by status dropdown (only if not overridden by search)
    if (statusFilter !== "all" && !searchQuery) {
      result = result.filter((bc) => bc.status === statusFilter);
    }

    // Sort
    result.sort((a, b) => {
      switch (sortBy) {
        case "roi":
          return b.roi_percentage - a.roi_percentage;
        case "investment":
          return b.total_investment - a.total_investment;
        case "date":
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

    setFilteredCases(result);
  }, [businessCases, searchQuery, statusFilter, sortBy]);

  const handleDelete = async (id: string, projectName: string) => {
    const { error } = await supabase.from("business_cases").delete().eq("id", id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete business case.",
        variant: "destructive",
      });
    } else {
      setBusinessCases((prev) => prev.filter((bc) => bc.id !== id));
      toast({
        title: "Business case deleted",
        description: `"${projectName}" has been removed.`,
      });
    }
  };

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

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Business Cases</h1>
                <p className="text-muted-foreground">
                  {filteredCases.length} business case{filteredCases.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              <Sparkles className="w-4 h-4 mr-1" />
              Create with AI
            </Button>
          </div>

          {/* BoBo Search Bar */}
          <BoBoSearchBar
            placeholder="Ask BoBo to find business cases... (e.g., 'show approved cases', 'high ROI')"
            onSearch={setSearchQuery}
          />

          {/* Filters */}
          <Card className="border-none shadow-soft">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex gap-2 flex-1">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[140px]">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="submitted">Submitted</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">Date Created</SelectItem>
                      <SelectItem value="roi">ROI %</SelectItem>
                      <SelectItem value="investment">Investment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Business Cases Grid */}
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : filteredCases.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  {businessCases.length === 0
                    ? "No business cases yet."
                    : "No business cases match your filters."}
                </p>
                {businessCases.length === 0 && (
                  <Button onClick={() => navigate("/dashboard")}>
                    Chat with BoBo to generate one
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCases.map((bc) => {
                const status = statusConfig[bc.status] || statusConfig.draft;

                return (
                  <Card
                    key={bc.id}
                    className="hover:shadow-md transition-shadow cursor-pointer group"
                    onClick={() => setSelectedCase(bc)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <Badge className={status.className}>{status.label}</Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(bc.id, bc.project_name);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                      <CardTitle className="text-lg mt-2">{bc.project_name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* ROI Display */}
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                          <TrendingUp className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-emerald-600">
                            {bc.roi_percentage.toFixed(0)}%
                          </p>
                          <p className="text-xs text-muted-foreground">Projected ROI</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Investment</p>
                            <p className="font-medium">{formatPrice(bc.total_investment)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Created</p>
                            <p className="font-medium">{formatDate(bc.created_at)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCase(bc);
                          }}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            toast({
                              title: "Coming Soon",
                              description: "PDF download will be available shortly.",
                            });
                          }}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          PDF
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      <BusinessCaseDetailModal
        businessCase={selectedCase}
        open={!!selectedCase}
        onClose={() => setSelectedCase(null)}
      />

      {/* Create Modal */}
      <CreateBusinessCaseModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          fetchBusinessCases();
        }}
      />
    </div>
  );
};

export default BusinessCases;
