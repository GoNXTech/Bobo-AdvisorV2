import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send, Bot, User as UserIcon, Loader2, LayoutGrid } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QuoteOptionsView, QuoteOption, QuoteSummary } from "@/components/QuoteOptionsView";
import { parseQuoteOptions, shouldShowQuoteOptions } from "@/lib/parseQuoteOptions";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface BoBoChatProps {
  onClose: () => void;
}

export const BoBoChat = ({ onClose }: BoBoChatProps) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm BoBo, your AI technology advisor. I'm here to help you find the perfect technology solutions for your business. What are you looking for today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuoteView, setShowQuoteView] = useState(false);
  const [quoteSummary, setQuoteSummary] = useState<QuoteSummary | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check for quote options whenever messages change
  useEffect(() => {
    const summary = parseQuoteOptions(messages);
    if (summary && summary.recommendations.length >= 2) {
      setQuoteSummary(summary);
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("bobo-chat", {
        body: { messages: [...messages, { role: "user", content: userMessage }] },
      });

      if (error) throw error;

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ]);
    } catch (error: any) {
      console.error("Chat error:", error);
      toast({
        title: "Error",
        description: "Failed to get response from BoBo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleViewQuotes = () => {
    setShowQuoteView(true);
  };

  const handleContinueChat = () => {
    setShowQuoteView(false);
  };

  const handleSaveQuote = async (option: QuoteOption) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast({
          title: "Sign in required",
          description: "Please sign in to save quotes.",
          variant: "destructive",
        });
        return;
      }

      const quoteNumber = `NXT-${Date.now().toString(36).toUpperCase()}`;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const { error } = await supabase.from("quotes").insert({
        user_id: session.user.id,
        quote_number: quoteNumber,
        products: [
          {
            name: option.productName,
            price: option.price,
            msrp: option.msrp,
            tier: option.tier,
            specifications: option.specifications,
          },
        ],
        total_amount: option.price,
        expires_at: expiresAt.toISOString(),
        status: "draft",
        notes: `${option.tier.charAt(0).toUpperCase() + option.tier.slice(1)} tier recommendation from BoBo AI`,
      });

      if (error) throw error;

      toast({
        title: "Quote saved!",
        description: `Quote ${quoteNumber} has been saved to your dashboard.`,
      });
    } catch (error: any) {
      console.error("Save quote error:", error);
      toast({
        title: "Error",
        description: "Failed to save quote. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleGenerateBusinessCase = (option: QuoteOption) => {
    // Add a message to continue the conversation about business case
    const businessCasePrompt = `Please generate a business case for the ${option.productName}. Include:
1. Executive summary
2. Cost-benefit analysis (comparing the $${option.price} price vs $${option.msrp} MSRP)
3. ROI projection
4. Implementation timeline
5. Risk assessment`;

    setShowQuoteView(false);
    setInput(businessCasePrompt);
    
    toast({
      title: "Business case request ready",
      description: "Click send to generate the business case.",
    });
  };

  const hasQuoteOptions = quoteSummary && quoteSummary.recommendations.length >= 2;

  // Show quote options view
  if (showQuoteView && quoteSummary) {
    return (
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-5xl max-h-[90vh] overflow-auto shadow-strong border-none">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4 border-b sticky top-0 bg-card z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-hero rounded-full flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle>BoBo's Recommendations</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Compare options and save your preferred quote
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </CardHeader>

          <QuoteOptionsView
            summary={quoteSummary}
            onContinueChat={handleContinueChat}
            onSaveQuote={handleSaveQuote}
            onGenerateBusinessCase={handleGenerateBusinessCase}
          />
        </Card>
      </div>
    );
  }

  // Show chat view
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-3xl h-[600px] flex flex-col shadow-strong border-none">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-hero rounded-full flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <CardTitle>BoBo AI</CardTitle>
              <p className="text-sm text-muted-foreground">
                Your Technology Advisor
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasQuoteOptions && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleViewQuotes}
                className="gap-2"
              >
                <LayoutGrid className="w-4 h-4" />
                View Quotes
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>

        <ScrollArea className="flex-1 p-6">
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="w-8 h-8 bg-gradient-hero rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg p-4 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
                {message.role === "user" && (
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 bg-gradient-hero rounded-full flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-muted rounded-lg p-4">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Quote options prompt */}
        {hasQuoteOptions && !loading && (
          <div className="mx-6 mb-2 p-3 bg-primary/5 border border-primary/20 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">
                {quoteSummary.recommendations.length} options ready to compare
              </span>
            </div>
            <Button size="sm" onClick={handleViewQuotes} className="gap-2">
              View Quote Cards
            </Button>
          </div>
        )}

        <CardContent className="border-t pt-4">
          <div className="flex gap-2">
            <Input
              placeholder="Ask BoBo about technology products..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
            />
            <Button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="bg-gradient-hero"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
