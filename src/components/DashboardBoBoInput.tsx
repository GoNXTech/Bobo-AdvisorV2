import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Loader2, User, FolderOpen, FileText, TrendingUp, CheckCircle2, ExternalLink, Scale, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { parseQuoteOptions, detectProductRecommendationsAdvanced, ProductDetectionResult } from "@/lib/parseQuoteOptions";
import { QuoteOption } from "@/components/QuoteOptionsView";
import { QuoteComparisonModal } from "@/components/QuoteComparisonModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
  hasProducts?: boolean;
  productDetection?: ProductDetectionResult;
  quoteId?: string;
  quoteIds?: string[];
  businessCaseId?: string;
}

interface ProjectQuote {
  id: string;
  quote_number: string;
  products: any;
  total_amount: number;
  stage: string;
  expires_at: string;
  created_at: string;
  status: string;
  notes: string | null;
  stage_history: any[];
  is_renewal?: boolean;
  budget_cycle?: string | null;
  project_id?: string | null;
  project_name?: string | null;
}

const QUICK_ACTIONS = [
  { label: "💻 Show me laptop quotes", prompt: "Show me laptop quotes for my team" },
  { label: "📁 Create a new project", prompt: "Help me create a new IT project" },
  { label: "📊 Generate a business case", prompt: "Generate a business case for new technology" },
];

// Generate project name from first message
function generateProjectName(message: string): string {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes("laptop")) return "Laptop Purchase";
  if (lowerMessage.includes("server")) return "Server Upgrade";
  if (lowerMessage.includes("security") || lowerMessage.includes("endpoint")) return "Security Solution";
  if (lowerMessage.includes("office") || lowerMessage.includes("keyboard") || lowerMessage.includes("mouse")) return "Office Equipment";
  if (lowerMessage.includes("network")) return "Network Infrastructure";
  if (lowerMessage.includes("software")) return "Software Acquisition";
  
  // Default: use first 40 chars
  const cleaned = message.substring(0, 40).trim();
  return cleaned.length > 0 ? cleaned : "New Technology Project";
}

export const DashboardBoBoInput = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [currentProjectName, setCurrentProjectName] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [projectQuotes, setProjectQuotes] = useState<ProjectQuote[]>([]);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [generatingQuote, setGeneratingQuote] = useState(false);
  const [generatingBusinessCase, setGeneratingBusinessCase] = useState(false);
  const [showQuoteCardsModal, setShowQuoteCardsModal] = useState(false);
  const [generatedQuoteIds, setGeneratedQuoteIds] = useState<string[]>([]);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Load project quotes when project changes
  useEffect(() => {
    if (currentProjectId) {
      loadProjectQuotes(currentProjectId);
    }
  }, [currentProjectId]);

  const loadProjectQuotes = async (projectId: string) => {
    const { data, error } = await supabase
      .from("quotes")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setProjectQuotes(data as ProjectQuote[]);
    }
  };

  const createProjectFromConversation = async (projectName: string): Promise<{ id: string; name: string }> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { data: project, error } = await supabase
      .from("projects")
      .insert({
        user_id: user.id,
        name: projectName,
        status: "planning",
        description: `Auto-created from BoBo AI conversation`,
        status_history: [{
          status: "planning",
          changed_at: new Date().toISOString(),
          note: "Project created from BoBo conversation"
        }]
      })
      .select()
      .single();

    if (error) throw error;

    return { id: project.id, name: project.name };
  };

  const createOrUpdateConversation = async (projectId: string, msgs: Message[]) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const conversationMessages = msgs.map(m => ({
      role: m.role,
      content: m.content,
      created_at: m.created_at
    }));

    if (conversationId) {
      // Update existing conversation
      await supabase
        .from("conversations")
        .update({
          messages: conversationMessages,
          updated_at: new Date().toISOString()
        })
        .eq("id", conversationId);
    } else {
      // Create new conversation
      const { data, error } = await supabase
        .from("conversations")
        .insert({
          user_id: user.id,
          project_id: projectId,
          messages: conversationMessages
        })
        .select()
        .single();

      if (!error && data) {
        setConversationId(data.id);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessageContent = inputMessage.trim();
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Sign in required",
          description: "Please sign in to chat with BoBo.",
          variant: "destructive",
        });
        return;
      }

      // AUTO-CREATE PROJECT if first message
      let projectId = currentProjectId;
      if (!projectId) {
        const projectName = generateProjectName(userMessageContent);
        const newProject = await createProjectFromConversation(projectName);
        
        projectId = newProject.id;
        setCurrentProjectId(newProject.id);
        setCurrentProjectName(newProject.name);
        
        toast({
          title: "Project Created",
          description: `Created project: "${newProject.name}"`,
        });
      }

      // Add user message to display immediately
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: userMessageContent,
        created_at: new Date().toISOString(),
      };

      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      setInputMessage("");
      setIsLoading(true);

      // Build conversation history for API
      const conversationHistory = updatedMessages.map((m) => ({ 
        role: m.role === "system" ? "assistant" : m.role, 
        content: m.content 
      }));

      // Call BoBo AI edge function
      const { data, error } = await supabase.functions.invoke("bobo-chat", {
        body: { messages: conversationHistory },
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      // Detect products with advanced detection
      const productDetection = detectProductRecommendationsAdvanced(data.response);

      // Add assistant response
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.response,
        created_at: new Date().toISOString(),
        hasProducts: productDetection.hasProducts,
        productDetection: productDetection,
      };

      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);

      // Save conversation to project
      if (projectId) {
        await createOrUpdateConversation(projectId, finalMessages);
      }

    } catch (error: any) {
      console.error("Error getting BoBo response:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to get response from BoBo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateQuote = async (messageContent: string) => {
    if (!currentProjectId) return;
    
    setGeneratingQuote(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Parse ALL products from the conversation
      const allMessages = messages.map(m => ({ role: m.role, content: m.content }));
      const quoteSummary = parseQuoteOptions(allMessages);
      
      if (!quoteSummary || quoteSummary.recommendations.length === 0) {
        toast({
          title: "No products found",
          description: "Could not detect product recommendations in the conversation.",
          variant: "destructive",
        });
        setGeneratingQuote(false);
        return;
      }

      // Create SEPARATE quotes for each product
      const createdQuotes: string[] = [];
      const quoteNumbers: string[] = [];

      for (const recommendation of quoteSummary.recommendations) {
        const isEndpointProtection = recommendation.specifications?.category === "Endpoint Protection";
        const tier = isEndpointProtection ? "Security" : 
                    recommendation.tier === "affordable" ? "Affordable" :
                    recommendation.tier === "standard" ? "Standard" : "Premium";

        const quoteNumber = `NXT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        
        const product = {
          name: recommendation.productName,
          price: recommendation.price,
          msrp: recommendation.msrp,
          tier: tier,
          specifications: recommendation.specifications
        };

        const { data: quote, error: quoteError } = await supabase
          .from("quotes")
          .insert({
            user_id: user.id,
            project_id: currentProjectId,
            quote_number: quoteNumber,
            products: [product],
            total_amount: recommendation.price,
            stage: "received",
            status: "draft",
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            stage_history: [{
              stage: "received",
              changed_at: new Date().toISOString(),
              note: `${tier} tier - ${recommendation.productName}`
            }],
            notes: `${tier} tier option - ${recommendation.description}`,
            conversation_id: conversationId
          })
          .select()
          .single();

        if (quoteError) {
          console.error("Error creating quote:", quoteError);
          continue;
        }

        createdQuotes.push(quote.id);
        quoteNumbers.push(quoteNumber);
      }

      if (createdQuotes.length === 0) {
        throw new Error("Failed to create any quotes");
      }

      // Store for View Quote Cards button
      setGeneratedQuoteIds(createdQuotes);

      // Add system message with View Quote Cards button
      const systemMsg: Message = {
        id: `system-${Date.now()}`,
        role: "system",
        content: `✅ Created ${createdQuotes.length} quote${createdQuotes.length > 1 ? 's' : ''}: ${quoteNumbers.join(", ")}`,
        quoteIds: createdQuotes,
        created_at: new Date().toISOString()
      };

      setMessages(prev => [...prev, systemMsg]);
      
      // Reload project quotes
      await loadProjectQuotes(currentProjectId);

      toast({
        title: "Quotes Generated",
        description: `Successfully created ${createdQuotes.length} separate quote${createdQuotes.length > 1 ? 's' : ''}`,
      });

    } catch (error: any) {
      console.error("Error generating quote:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate quote.",
        variant: "destructive",
      });
    } finally {
      setGeneratingQuote(false);
    }
  };

  const handleGenerateBusinessCase = async (messageContent: string) => {
    if (!currentProjectId) return;
    
    setGeneratingBusinessCase(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Parse products from the conversation
      const allMessages = messages.map(m => ({ role: m.role, content: m.content }));
      const quoteSummary = parseQuoteOptions(allMessages);
      
      const products = quoteSummary?.recommendations || [];
      const totalInvestment = products.reduce((sum: number, p: QuoteOption) => sum + p.price, 0);

      // Generate business case using the conversation context
      const { data: businessCase, error: bcError } = await supabase
        .from("business_cases")
        .insert({
          user_id: user.id,
          project_id: currentProjectId,
          project_name: currentProjectName,
          status: "draft",
          total_investment: totalInvestment || 5000,
          annual_savings: Math.round((totalInvestment || 5000) * 0.25), // Estimate 25% savings
          roi_percentage: 25,
          payback_period: 12,
          executive_summary: `Business case for ${currentProjectName}. This investment addresses the technology needs identified in the BoBo AI consultation.`,
          proposed_solution: products.length > 0 
            ? `Recommended solution includes: ${products.map((p: QuoteOption) => p.productName).join(", ")}`
            : `Technology solution to address ${currentProjectName} requirements.`,
          productivity_improvements: "Improved efficiency and reduced manual processes.",
          risk_mitigation: "Modern technology reduces security and operational risks.",
          competitive_advantage: "Stay ahead with up-to-date technology infrastructure.",
        })
        .select()
        .single();

      if (bcError) throw bcError;

      // Add system message
      const systemMsg: Message = {
        id: `system-${Date.now()}`,
        role: "system",
        content: `✅ Business case has been generated with ROI analysis and saved to your project.`,
        businessCaseId: businessCase.id,
        created_at: new Date().toISOString()
      };

      setMessages(prev => [...prev, systemMsg]);

      toast({
        title: "Business Case Generated",
        description: "Business case created successfully",
      });

    } catch (error: any) {
      console.error("Error generating business case:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate business case.",
        variant: "destructive",
      });
    } finally {
      setGeneratingBusinessCase(false);
    }
  };

  const handleQuickAction = (prompt: string) => {
    setInputMessage(prompt);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  };

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const maxHeight = 200; // ~8 lines
      const newHeight = Math.min(textareaRef.current.scrollHeight, maxHeight);
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [inputMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ctrl+Enter, Cmd+Enter, or Shift+Enter → Add new line
    if ((e.ctrlKey || e.metaKey || e.shiftKey) && e.key === 'Enter') {
      // Let default behavior add new line
      return;
    }
    
    // Enter alone → Send message
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const hasConversation = messages.length > 0;

  // Format quotes for comparison modal
  const quotesForComparison = projectQuotes.map(q => ({
    ...q,
    stage_history: q.stage_history || [],
    project_name: currentProjectName
  }));

  return (
    <div className="bg-card rounded-xl shadow-medium border border-border overflow-hidden relative">
      {/* Project Indicator */}
      {currentProjectId && (
        <div className="flex items-center justify-between px-4 py-3 bg-primary/5 border-b border-border">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Project: {currentProjectName}</span>
            {projectQuotes.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {projectQuotes.length} quote{projectQuotes.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/projects`)}
            className="text-xs gap-1 h-7"
          >
            View <ExternalLink className="w-3 h-3" />
          </Button>
        </div>
      )}

      {/* Messages Area */}
      <div className={`${hasConversation ? "block" : "hidden"}`}>
        <ScrollArea className="h-[350px] p-4">
          <div className="space-y-4">
            {messages.map((msg) => (
              msg.role === "system" ? (
                <SystemMessage 
                  key={msg.id} 
                  message={msg} 
                  onViewQuote={() => msg.quoteId && navigate(`/quotes`)}
                  onViewQuoteCards={() => {
                    if (msg.quoteIds && msg.quoteIds.length > 0) {
                      setGeneratedQuoteIds(msg.quoteIds);
                      setShowQuoteCardsModal(true);
                    }
                  }}
                  onViewBusinessCase={() => msg.businessCaseId && navigate(`/business-cases`)}
                  onViewProject={() => currentProjectId && navigate(`/projects`)}
                />
              ) : (
                <MessageBubble 
                  key={msg.id} 
                  message={msg}
                  onGenerateQuote={() => handleGenerateQuote(msg.content)}
                  onGenerateBusinessCase={() => handleGenerateBusinessCase(msg.content)}
                  generatingQuote={generatingQuote}
                  generatingBusinessCase={generatingBusinessCase}
                />
              )
            ))}
            {isLoading && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </div>

      {/* Welcome State - Show when no messages */}
      {!hasConversation && (
        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-7 h-7 text-secondary" />
          </div>
          <h3 className="font-semibold text-lg text-foreground mb-1">BoBo AI</h3>
          <p className="text-sm text-muted-foreground">
            Ask me anything! I'll create a project and help you find the perfect technology solutions.
          </p>
        </div>
      )}

      {/* Input Area - Always visible */}
      <div className="p-4 border-t border-border bg-muted/30">
        <div className="flex gap-3 items-end">
          <Textarea
            ref={textareaRef}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything... 'Show me laptop quotes' or 'Create a project'"
            className="flex-1 min-h-[48px] max-h-[200px] text-base bg-background resize-none py-3"
            disabled={isLoading}
            rows={1}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
            className="h-12 px-6 bg-secondary hover:bg-secondary/90 text-secondary-foreground flex-shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>

        {/* Quick Actions - Show only when no conversation */}
        {!hasConversation && (
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground mb-3">Or try these quick actions:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  onClick={() => handleQuickAction(action.prompt)}
                  className="px-4 py-2 text-sm bg-background hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg border border-border transition-all hover:-translate-y-0.5"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating Compare Bar - Shows when 2+ quotes exist */}
      {projectQuotes.length >= 2 && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 animate-in slide-in-from-bottom-4">
          <div className="flex items-center gap-3 px-4 py-2 bg-card border-2 border-primary rounded-full shadow-lg">
            <span className="text-sm font-medium">{projectQuotes.length} quotes in project</span>
            <Button
              size="sm"
              onClick={() => setShowComparisonModal(true)}
              className="gap-1 h-7"
            >
              <Scale className="w-3 h-3" />
              Compare
            </Button>
          </div>
        </div>
      )}

      {/* Quote Comparison Modal */}
      {showComparisonModal && projectQuotes.length >= 2 && (
        <QuoteComparisonModal
          quotes={quotesForComparison.slice(0, 2) as any}
          open={showComparisonModal}
          onClose={() => setShowComparisonModal(false)}
        />
      )}

      {/* Quote Cards Modal */}
      <QuoteCardsModal 
        open={showQuoteCardsModal}
        onClose={() => setShowQuoteCardsModal(false)}
        quotes={projectQuotes.filter(q => generatedQuoteIds.includes(q.id))}
        onNavigateToQuotes={() => {
          setShowQuoteCardsModal(false);
          navigate('/quotes');
        }}
      />
    </div>
  );
};

// Message bubble component with action buttons
function MessageBubble({ 
  message, 
  onGenerateQuote, 
  onGenerateBusinessCase,
  generatingQuote,
  generatingBusinessCase
}: { 
  message: Message;
  onGenerateQuote?: () => void;
  onGenerateBusinessCase?: () => void;
  generatingQuote?: boolean;
  generatingBusinessCase?: boolean;
}) {
  const isUser = message.role === "user";
  const showActions = !isUser && message.hasProducts;
  const detection = message.productDetection;

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-secondary-foreground"
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
      </div>

      {/* Message Content */}
      <div className={`max-w-[80%] ${isUser ? "" : ""}`}>
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-primary text-primary-foreground rounded-br-md"
              : "bg-card border border-border text-foreground rounded-bl-md"
          }`}
        >
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>

        {/* Action Buttons for product recommendations */}
        {showActions && (
          <div className="mt-2 ml-1 space-y-2">
            {/* Quote count breakdown */}
            {detection && detection.totalQuotes > 0 && (
              <div className="text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1">
                {detection.hardwareCount > 0 && (
                  <span>{detection.hardwareCount} hardware option{detection.hardwareCount > 1 ? 's' : ''}</span>
                )}
                {detection.hardwareCount > 0 && detection.epCount > 0 && <span> + </span>}
                {detection.epCount > 0 && (
                  <span>{detection.epCount} endpoint protection</span>
                )}
                <span className="text-primary font-medium"> = {detection.totalQuotes} quote{detection.totalQuotes > 1 ? 's' : ''}</span>
              </div>
            )}
            
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={onGenerateQuote}
                disabled={generatingQuote}
                className="h-7 text-xs gap-1"
              >
                {generatingQuote ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <FileText className="w-3 h-3" />
                )}
                Generate {detection?.totalQuotes || ''} Quote{(detection?.totalQuotes || 0) > 1 ? 's' : ''}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onGenerateBusinessCase}
                disabled={generatingBusinessCase}
                className="h-7 text-xs gap-1"
              >
                {generatingBusinessCase ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <TrendingUp className="w-3 h-3" />
                )}
                Business Case
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// System message component for confirmations
function SystemMessage({ 
  message,
  onViewQuote,
  onViewQuoteCards,
  onViewBusinessCase,
  onViewProject
}: { 
  message: Message;
  onViewQuote?: () => void;
  onViewQuoteCards?: () => void;
  onViewBusinessCase?: () => void;
  onViewProject?: () => void;
}) {
  const hasMultipleQuotes = message.quoteIds && message.quoteIds.length > 0;
  const quoteCount = message.quoteIds?.length || 0;

  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center flex-shrink-0">
        <CheckCircle2 className="w-4 h-4" />
      </div>
      <div className="flex-1 bg-accent/10 border border-accent/20 rounded-lg px-4 py-3">
        <p className="text-sm text-foreground">{message.content}</p>
        <div className="flex flex-wrap gap-2 mt-2">
          {hasMultipleQuotes && (
            <Button 
              size="sm" 
              variant="default" 
              onClick={onViewQuoteCards} 
              className="h-7 text-xs gap-1 bg-accent hover:bg-accent/90"
            >
              <LayoutGrid className="w-3 h-3" />
              View Quote Cards ({quoteCount})
            </Button>
          )}
          {message.quoteId && !hasMultipleQuotes && (
            <Button size="sm" variant="ghost" onClick={onViewQuote} className="h-6 text-xs">
              View Quote
            </Button>
          )}
          {message.businessCaseId && (
            <Button size="sm" variant="ghost" onClick={onViewBusinessCase} className="h-6 text-xs">
              View Business Case
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={onViewProject} className="h-6 text-xs">
            View Project
          </Button>
        </div>
      </div>
    </div>
  );
}

// Quote Cards Modal component
function QuoteCardsModal({
  open,
  onClose,
  quotes,
  onNavigateToQuotes
}: {
  open: boolean;
  onClose: () => void;
  quotes: ProjectQuote[];
  onNavigateToQuotes: () => void;
}) {
  const getTierInfo = (quote: ProjectQuote) => {
    const notes = quote.notes || '';
    const product = quote.products?.[0];
    
    if (notes.includes('Security') || product?.specifications?.category === 'Endpoint Protection') {
      return { label: 'Security', className: 'bg-emerald-500 text-white' };
    }
    if (notes.includes('Affordable') || product?.tier === 'Affordable') {
      return { label: 'Affordable', className: 'bg-blue-500 text-white' };
    }
    if (notes.includes('Standard') || product?.tier === 'Standard') {
      return { label: 'Standard', className: 'bg-primary text-primary-foreground' };
    }
    if (notes.includes('Premium') || product?.tier === 'Premium') {
      return { label: 'Premium', className: 'bg-purple-500 text-white' };
    }
    return { label: 'Quote', className: 'bg-muted text-muted-foreground' };
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-primary" />
            BoBo's Recommendations ({quotes.length} Quotes)
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {quotes.map((quote) => {
            const tierInfo = getTierInfo(quote);
            const product = quote.products?.[0];
            
            return (
              <Card key={quote.id} className="hover:shadow-lg transition-shadow border-2 hover:border-primary/50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <Badge className={tierInfo.className}>
                      {tierInfo.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {quote.quote_number}
                    </span>
                  </div>
                  
                  <h3 className="font-semibold text-foreground mb-2 line-clamp-2">
                    {product?.name || 'Quote'}
                  </h3>
                  
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="text-2xl font-bold text-foreground">
                      ${quote.total_amount.toLocaleString()}
                    </span>
                    {product?.msrp && product.msrp > quote.total_amount && (
                      <span className="text-sm text-muted-foreground line-through">
                        ${product.msrp.toLocaleString()}
                      </span>
                    )}
                  </div>
                  
                  {product?.specifications && (
                    <div className="text-xs text-muted-foreground space-y-1 mb-3">
                      {Object.entries(product.specifications)
                        .filter(([key]) => !['isMonthly', 'category'].includes(key))
                        .slice(0, 3)
                        .map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="capitalize">{key.replace(/_/g, ' ')}:</span>
                            <span className="font-medium">{String(value)}</span>
                          </div>
                        ))}
                    </div>
                  )}
                  
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 h-8 text-xs"
                      onClick={onNavigateToQuotes}
                    >
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        
        <div className="flex justify-center mt-4 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Continue Conversation
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center flex-shrink-0">
        <Sparkles className="w-4 h-4" />
      </div>
      <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
        <div className="flex gap-1">
          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  );
}
