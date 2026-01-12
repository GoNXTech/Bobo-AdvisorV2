import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Save, FileText, Sparkles, ArrowLeft } from "lucide-react";

export interface QuoteOption {
  id: string;
  tier: "affordable" | "standard" | "premium";
  productName: string;
  description: string;
  price: number;
  ourCost: number;
  msrp: number;
  specifications: {
    [key: string]: string;
  };
}

export interface QuoteSummary {
  userRequest: string;
  category: string;
  recommendations: QuoteOption[];
}

interface QuoteOptionsViewProps {
  summary: QuoteSummary;
  onContinueChat: () => void;
  onSaveQuote: (option: QuoteOption) => void;
  onGenerateBusinessCase: (option: QuoteOption) => void;
}

const tierConfig = {
  affordable: {
    label: "Affordable",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    gradient: "from-emerald-500/5 to-emerald-500/10",
  },
  standard: {
    label: "Standard",
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    gradient: "from-blue-500/5 to-blue-500/10",
  },
  premium: {
    label: "Premium",
    className: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    gradient: "from-purple-500/5 to-purple-500/10",
  },
};

export const QuoteOptionsView = ({
  summary,
  onContinueChat,
  onSaveQuote,
  onGenerateBusinessCase,
}: QuoteOptionsViewProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);
  };

  const calculateSavings = (msrp: number, price: number) => {
    return msrp - price;
  };

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
      {/* Summary Card */}
      <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-hero rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-lg">Your Request</CardTitle>
                <CardDescription className="text-base mt-1">
                  {summary.userRequest}
                </CardDescription>
              </div>
            </div>
            <Button variant="outline" onClick={onContinueChat} className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Continue Conversation
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary" className="text-sm">
            {summary.category}
          </Badge>
        </CardContent>
      </Card>

      {/* Quote Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {summary.recommendations.map((option) => {
          const config = tierConfig[option.tier];
          const savings = calculateSavings(option.msrp, option.price);

          return (
            <Card
              key={option.id}
              className={`relative overflow-hidden bg-gradient-to-b ${config.gradient} hover:shadow-lg transition-all duration-300`}
            >
              {/* Tier Badge */}
              <div className="absolute top-4 right-4">
                <Badge className={config.className}>{config.label}</Badge>
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-lg pr-20">{option.productName}</CardTitle>
                <CardDescription className="text-sm line-clamp-2">
                  {option.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Price Display */}
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-primary">
                      {formatPrice(option.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="line-through">{formatPrice(option.msrp)} MSRP</span>
                    <Badge variant="secondary" className="bg-accent/10 text-accent">
                      Save {formatPrice(savings)}
                    </Badge>
                  </div>
                </div>

                {/* Specifications */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground">
                    Key Specifications
                  </h4>
                  <div className="grid gap-1.5">
                    {Object.entries(option.specifications).map(([key, value]) => (
                      <div
                        key={key}
                        className="flex justify-between text-sm bg-background/50 rounded px-2 py-1"
                      >
                        <span className="text-muted-foreground capitalize">
                          {key.replace(/_/g, " ")}
                        </span>
                        <span className="font-medium">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col gap-2 pt-4">
                <Button
                  onClick={() => onSaveQuote(option)}
                  className="w-full gap-2"
                  variant={option.tier === "standard" ? "default" : "outline"}
                >
                  <Save className="w-4 h-4" />
                  Save Quote
                </Button>
                <Button
                  onClick={() => onGenerateBusinessCase(option)}
                  variant="ghost"
                  className="w-full gap-2 text-muted-foreground hover:text-foreground"
                >
                  <FileText className="w-4 h-4" />
                  Generate Business Case
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* CTA Card */}
      <Card className="bg-muted/50 border-dashed">
        <CardContent className="flex items-center justify-between py-6">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-6 h-6 text-muted-foreground" />
            <div>
              <p className="font-medium">Need something different?</p>
              <p className="text-sm text-muted-foreground">
                Let BoBo know and we'll find the perfect match for you.
              </p>
            </div>
          </div>
          <Button onClick={onContinueChat} className="gap-2 bg-gradient-hero">
            <MessageSquare className="w-4 h-4" />
            Continue Chat
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
