import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send, Bot, User as UserIcon, Loader2, LayoutGrid, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QuoteOptionsView, QuoteOption, QuoteSummary } from "@/components/QuoteOptionsView";
import { parseQuoteOptions, shouldShowQuoteOptions } from "@/lib/parseQuoteOptions";
import { ChatHistorySidebar, Conversation, Message } from "@/components/ChatHistorySidebar";

interface BoBoChatProps {
  onClose: () => void;
}

const INITIAL_MESSAGE: Message = {
  role: "assistant",
  content:
    "Hi! I'm BoBo, your AI technology advisor. I'm here to help you find the perfect technology solutions for your business. What are you looking for today?",
};

export const BoBoChat = ({ onClose }: BoBoChatProps) => {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuoteView, setShowQuoteView] = useState(false);
  const [quoteSummary, setQuoteSummary] = useState<QuoteSummary | null>(null);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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

  // Auto-save conversation when messages change (debounced)
  useEffect(() => {
    if (messages.length > 1) {
      // Clear any existing timeout
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      // Debounce auto-save by 2 seconds
      autoSaveTimeoutRef.current = setTimeout(() => {
        saveConversation();
      }, 2000);
    }
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [messages]);

  // Load most recent conversation on mount
  useEffect(() => {
    loadMostRecentConversation();
  }, []);

  const loadMostRecentConversation = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("user_id", session.user.id)
      .order("updated_at", { ascending: false })
      .limit(1);

    if (!error && data && data.length > 0) {
      const conv = data[0];
      const parsedMessages = conv.messages as unknown as Message[];
      if (parsedMessages.length > 1) {
        setCurrentConversationId(conv.id);
        setMessages(parsedMessages);
      }
    }
  };

  const saveConversation = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || messages.length <= 1) return;

    try {
      if (currentConversationId) {
        // Update existing conversation
        await supabase
          .from("conversations")
          .update({
            messages: messages as unknown as any,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentConversationId);
      } else {
        // Create new conversation
        const { data, error } = await supabase
          .from("conversations")
          .insert({
            user_id: session.user.id,
            messages: messages as unknown as any,
          })
          .select()
          .single();

        if (!error && data) {
          setCurrentConversationId(data.id);
        }
      }
    } catch (error) {
      console.error("Error saving conversation:", error);
    }
  };

  const handleNewChat = async () => {
    // Save current conversation first
    if (messages.length > 1) {
      await saveConversation();
    }
    // Reset to new chat
    setMessages([INITIAL_MESSAGE]);
    setCurrentConversationId(null);
    setQuoteSummary(null);
    setShowQuoteView(false);
  };

  const handleSelectConversation = (conversation: Conversation) => {
    setMessages(conversation.messages);
    setCurrentConversationId(conversation.id);
    setShowQuoteView(false);
  };

  const handleConversationsLoaded = (loadedConversations: Conversation[]) => {
    setConversations(loadedConversations);
  };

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

      const newMessages: Message[] = [
        ...messages,
        { role: "user", content: userMessage },
        { role: "assistant", content: data.response },
      ];
      setMessages(newMessages);

      // Check if this is a business case response and save it
      if (data.response.toLowerCase().includes("business case") && 
          data.response.toLowerCase().includes("roi")) {
        await saveBusinessCaseFromResponse(data.response, userMessage);
      }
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

  const saveBusinessCaseFromResponse = async (response: string, userPrompt: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    // Try to extract ROI percentage from response
    const roiMatch = response.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:ROI|return on investment)/i);
    const investmentMatch = response.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:investment|cost|price)/i);
    const savingsMatch = response.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:savings?|annually|per year)/i);

    const roi = roiMatch ? parseFloat(roiMatch[1]) : 0;
    const investment = investmentMatch ? parseFloat(investmentMatch[1].replace(/,/g, "")) : 0;
    const savings = savingsMatch ? parseFloat(savingsMatch[1].replace(/,/g, "")) : 0;

    // Extract project name from user prompt
    const projectName = userPrompt.length > 50 
      ? userPrompt.substring(0, 50) + "..." 
      : userPrompt;

    try {
      const { error } = await supabase.from("business_cases").insert({
        user_id: session.user.id,
        project_name: `Business Case: ${projectName}`,
        status: "draft",
        total_investment: investment,
        annual_savings: savings,
        roi_percentage: roi,
        executive_summary: response.substring(0, 1000),
      });

      if (!error) {
        toast({
          title: "Business case saved!",
          description: "View it in the Business Cases dashboard.",
        });
      }
    } catch (error) {
      console.error("Error saving business case:", error);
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

  // Show chat view with sidebar
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-5xl h-[700px] flex shadow-strong border-none overflow-hidden">
        {/* Chat History Sidebar */}
        <ChatHistorySidebar
          activeConversationId={currentConversationId}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onConversationsLoaded={handleConversationsLoaded}
        />

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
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
        </div>
      </Card>
    </div>
  );
};
