import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Trash2, FileText, Calendar, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { QuoteDetailModal } from "@/components/QuoteDetailModal";
import { BoBoChat } from "@/components/BoBoChat";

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
}

const Quotes = () => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [businessCasePrompt, setBusinessCasePrompt] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchQuotes();
  }, []);

  const fetchQuotes = async () => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    const { data, error } = await supabase
      .from("quotes")
      .select("*")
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
      setQuotes((data as unknown as Quote[]) || []);
    }
    setLoading(false);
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

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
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
          ) : (
            <div className="space-y-4">
              {quotes.map((quote) => {
                const product = quote.products[0];
                const tier = tierConfig[product?.tier] || tierConfig.standard;

                return (
                  <Card
                    key={quote.id}
                    className="hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSelectedQuote(quote)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">{quote.quote_number}</CardTitle>
                            <Badge className={tier.className}>{tier.label}</Badge>
                            <Badge variant="outline" className="capitalize">
                              {quote.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{product?.name}</p>
                        </div>
                        <span className="text-2xl font-bold text-primary">
                          {formatPrice(quote.total_amount)}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-6 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" />
                            <span>Created {formatDate(quote.created_at)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Package className="w-4 h-4" />
                            <span>Expires {formatDate(quote.expires_at)}</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={(e) => handleDelete(e, quote.id, quote.quote_number)}
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Quote Detail Modal */}
      <QuoteDetailModal
        quote={selectedQuote}
        open={!!selectedQuote}
        onClose={() => setSelectedQuote(null)}
        onGenerateBusinessCase={handleGenerateBusinessCase}
      />

      {/* BoBo Chat for Business Case Generation */}
      {showChat && <BoBoChat onClose={() => setShowChat(false)} />}
    </div>
  );
};

export default Quotes;
