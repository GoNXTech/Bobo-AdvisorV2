import { useState, useEffect, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send, Bot, User as UserIcon, Loader2, LayoutGrid, MoreVertical, Trash2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QuoteOptionsView, QuoteOption, QuoteSummary } from "@/components/QuoteOptionsView";
import { parseQuoteOptions } from "@/lib/parseQuoteOptions";
import { ChatHistorySidebar, Conversation, Message } from "@/components/ChatHistorySidebar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ProjectContextBanner,
  ProjectContextProject,
  ProjectContextStats,
} from "@/components/ProjectContextBanner";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileChatHeader } from "@/components/mobile/MobileChatHeader";
import { MobileMessageBubble } from "@/components/mobile/MobileMessageBubble";
import { MobileTypingIndicator } from "@/components/mobile/MobileTypingIndicator";
import { MobileChatInput } from "@/components/mobile/MobileChatInput";
import { MobileChatSidebar } from "@/components/mobile/MobileChatSidebar";
import { PreSalesHelpLink } from "@/components/PreSalesHelpLink";
import { cn } from "@/lib/utils";

interface BoBoChatProps {
  onClose: () => void;
  initialConversationId?: string | null;
  continuationQuoteId?: string | null;
  onCloseReturnToQuote?: (quoteId: string) => void;
}

type ProjectMatch = ProjectContextProject & {
  score: number;
};

const INITIAL_MESSAGE: Message = {
  role: "assistant",
  content:
    "Hi! I'm BoBo, your AI technology advisor. I'm here to help you find the perfect technology solutions for your business. What are you looking for today?",
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const levenshtein = (aRaw: string, bRaw: string) => {
  const a = normalize(aRaw);
  const b = normalize(bRaw);
  if (!a) return b.length;
  if (!b) return a.length;

  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[a.length][b.length];
};

const scoreProjectName = (query: string, projectName: string) => {
  const q = normalize(query);
  const p = normalize(projectName);
  if (!q || !p) return 0;
  if (q === p) return 100;
  if (p.includes(q)) return 85;
  if (q.includes(p)) return 80;

  const distance = levenshtein(q, p);
  const maxLen = Math.max(q.length, p.length);
  const similarity = maxLen === 0 ? 0 : 1 - distance / maxLen;
  return Math.round(similarity * 75);
};

const extractProjectName = (message: string): string | null => {
  const msg = message.trim();

  // Prefer explicit "project called/named X" patterns.
  const explicit = msg.match(/project\s+(?:called|named)\s+["']?(.+?)["']?$/i);
  if (explicit?.[1]) return explicit[1].trim();

  // "add/save/link/include/put ... to/in X" patterns.
  const toIn = msg.match(
    /\b(?:add|save|link|include|put|move)\b[\s\S]*?\b(?:to|in|into)\b\s+["']?(.+?)["']?$/i
  );
  if (toIn?.[1] && toIn[1].length >= 3) return toIn[1].trim();

  // Generic "to my project X".
  const myProject = msg.match(/to\s+my\s+project\s+["']?(.+?)["']?$/i);
  if (myProject?.[1]) return myProject[1].trim();

  return null;
};

export const BoBoChat = ({ onClose, initialConversationId, continuationQuoteId, onCloseReturnToQuote }: BoBoChatProps) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuoteView, setShowQuoteView] = useState(false);
  const [quoteSummary, setQuoteSummary] = useState<QuoteSummary | null>(null);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  const [currentProject, setCurrentProject] = useState<ProjectContextProject | null>(null);
  const [currentProjectStats, setCurrentProjectStats] = useState<ProjectContextStats | null>(null);

  const [projectLinkDialogOpen, setProjectLinkDialogOpen] = useState(false);
  const [projectLinkQuery, setProjectLinkQuery] = useState<string>("");
  const [projectLinkMatches, setProjectLinkMatches] = useState<ProjectMatch[]>([]);
  const [pendingSendAfterLink, setPendingSendAfterLink] = useState(false);
  
  // Delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeletingChat, setIsDeletingChat] = useState(false);
  const [deletedConversationId, setDeletedConversationId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const continuationProcessedRef = useRef<string | null>(null);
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
      if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
      autoSaveTimeoutRef.current = setTimeout(() => {
        saveConversation();
      }, 2000);
    }
    return () => {
      if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    };
  }, [messages]);

  // Load specific conversation if initialConversationId is provided, otherwise load most recent
  useEffect(() => {
    if (initialConversationId) {
      loadConversationById(initialConversationId);
    } else {
      loadMostRecentConversation();
    }
  }, [initialConversationId]);

  // Handle continuation from a quote - this effect runs when conversation is loaded
  // We use a ref to prevent duplicate processing
  useEffect(() => {
    const processContinuation = async () => {
      if (!continuationQuoteId || !currentConversationId || messages.length <= 1) return;
      if (continuationProcessedRef.current === continuationQuoteId) return;
      
      continuationProcessedRef.current = continuationQuoteId;
      
      try {
        const { data: quote, error } = await supabase
          .from('quotes')
          .select('quote_number, total_amount, products')
          .eq('id', continuationQuoteId)
          .single();

        if (error || !quote) return;

        const products = quote.products as any[];
        const productTier = products?.[0]?.tier || 'standard';
        const totalAmount = quote.total_amount || 0;

        // Check if we've already added a continuation message
        const lastMessage = messages[messages.length - 1];
        if (lastMessage?.content?.includes(quote.quote_number)) return;

        let userMessage: string;
        if (productTier === 'premium') {
          userMessage = `I've reviewed the quote (${quote.quote_number}) for $${totalAmount.toLocaleString()}. Can we explore more affordable alternatives while keeping similar features?`;
        } else if (productTier === 'affordable') {
          userMessage = `I've reviewed the quote (${quote.quote_number}) for $${totalAmount.toLocaleString()}. Can you show me higher-performance options with better specifications?`;
        } else {
          userMessage = `I've reviewed the quote (${quote.quote_number}) for $${totalAmount.toLocaleString()}. I'd like to explore some alternative configurations or compare with other options.`;
        }

        const newMessages: Message[] = [...messages, { role: 'user', content: userMessage }];
        setMessages(newMessages);
        
      } catch (error) {
        console.error('Error handling continuation from quote:', error);
      }
    };

    processContinuation();
  }, [continuationQuoteId, currentConversationId, messages]);

  const loadConversationById = async (conversationId: string) => {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

    if (!error && data) {
      const parsedMessages = data.messages as unknown as Message[];
      setCurrentConversationId(data.id);
      setMessages(parsedMessages.length > 0 ? parsedMessages : [INITIAL_MESSAGE]);
      await hydrateProjectContextFromConversation(data.id);
    }
  };

  const hasQuoteOptions = useMemo(
    () => !!quoteSummary && quoteSummary.recommendations.length >= 2,
    [quoteSummary]
  );

  const fetchProjectStats = async (projectId: string) => {
    const [{ count: convCount }, quotesResult, projectResult] = await Promise.all([
      supabase
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId),
      supabase
        .from("quotes")
        .select("id,total_amount", { count: "exact" })
        .eq("project_id", projectId),
      supabase.from("projects").select("budget_allocated").eq("id", projectId).single(),
    ]);

    const totalCost = (quotesResult.data || []).reduce(
      (sum, q) => sum + (q.total_amount || 0),
      0
    );

    return {
      conversationCount: convCount || 0,
      quoteCount: quotesResult.count || 0,
      totalCost,
      budgetAllocated: projectResult.data?.budget_allocated ?? null,
    } satisfies ProjectContextStats;
  };

  const hydrateProjectContextFromConversation = async (conversationId: string) => {
    const { data: conv } = await supabase
      .from("conversations")
      .select("project_id")
      .eq("id", conversationId)
      .maybeSingle();

    if (!conv?.project_id) {
      setCurrentProject(null);
      setCurrentProjectStats(null);
      return;
    }

    const { data: proj } = await supabase
      .from("projects")
      .select("id,name,status,budget_allocated")
      .eq("id", conv.project_id)
      .maybeSingle();

    if (!proj) {
      setCurrentProject(null);
      setCurrentProjectStats(null);
      return;
    }

    setCurrentProject({
      id: proj.id,
      name: proj.name,
      status: proj.status,
      budget_allocated: proj.budget_allocated,
    });

    const stats = await fetchProjectStats(proj.id);
    setCurrentProjectStats(stats);
  };

  const loadMostRecentConversation = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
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
        await hydrateProjectContextFromConversation(conv.id);
      }
    }
  };

  const saveConversation = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session || messages.length <= 1) return;

    try {
      if (currentConversationId) {
        await supabase
          .from("conversations")
          .update({
            messages: messages as unknown as any,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentConversationId);
      } else {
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

  const ensureConversationExists = async (messagesSnapshot: Message[]) => {
    if (currentConversationId) return currentConversationId;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return null;

    const { data, error } = await supabase
      .from("conversations")
      .insert({
        user_id: session.user.id,
        messages: messagesSnapshot as unknown as any,
      })
      .select("id")
      .single();

    if (error) return null;
    setCurrentConversationId(data.id);
    return data.id;
  };

  const findProjectMatches = async (query: string) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return [];

    const { data, error } = await supabase
      .from("projects")
      .select("id,name,status,budget_allocated")
      .eq("user_id", session.user.id);

    if (error) throw error;

    const matches = (data || [])
      .map((p) => ({
        id: p.id,
        name: p.name,
        status: p.status,
        budget_allocated: p.budget_allocated,
        score: scoreProjectName(query, p.name),
      }))
      .filter((m) => m.score >= 55)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return matches;
  };

  const linkConversationToProject = async (project: ProjectContextProject, conversationId: string) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    // 1. Link the conversation to the project
    await Promise.all([
      supabase
        .from("conversations")
        .update({ project_id: project.id, updated_at: new Date().toISOString() })
        .eq("id", conversationId),
      supabase
        .from("projects")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", project.id),
    ]);

    // 2. Find all quotes from THIS conversation and link them to the project
    // First try by conversation_id, then fall back to unlinked quotes from this user
    const { data: conversationQuotes } = await supabase
      .from("quotes")
      .select("id, quote_number, total_amount, products")
      .eq("conversation_id", conversationId);

    let quotesToLink = conversationQuotes || [];
    
    // If no quotes found by conversation_id, get all unlinked quotes from this user
    if (quotesToLink.length === 0) {
      const { data: unlinkedQuotes } = await supabase
        .from("quotes")
        .select("id, quote_number, total_amount, products")
        .eq("user_id", session.user.id)
        .is("project_id", null);
      
      quotesToLink = unlinkedQuotes || [];
    }

    if (quotesToLink.length > 0) {
      const quoteIds = quotesToLink.map((q) => q.id);
      await supabase
        .from("quotes")
        .update({ project_id: project.id, updated_at: new Date().toISOString() })
        .in("id", quoteIds);

      const totalValue = quotesToLink.reduce((sum, q) => sum + (q.total_amount || 0), 0);
      const quoteNames = quotesToLink.map((q) => {
        const products = q.products as any[];
        return products?.[0]?.name || q.quote_number;
      });

      toast({
        title: `✓ ${quotesToLink.length} quote${quotesToLink.length !== 1 ? "s" : ""} linked to ${project.name}`,
        description: quoteNames.slice(0, 3).join(", ") + (quoteNames.length > 3 ? ` +${quoteNames.length - 3} more` : "") + ` (Total: $${totalValue.toLocaleString()})`,
      });
    }

    // 3. Also link any business cases that don't have a project_id
    const { data: unlinkedBusinessCases } = await supabase
      .from("business_cases")
      .select("id, project_name")
      .eq("user_id", session.user.id)
      .is("project_id", null);

    if (unlinkedBusinessCases && unlinkedBusinessCases.length > 0) {
      const caseIds = unlinkedBusinessCases.map((bc) => bc.id);
      await supabase
        .from("business_cases")
        .update({ project_id: project.id, updated_at: new Date().toISOString() })
        .in("id", caseIds);

      toast({
        title: `✓ ${unlinkedBusinessCases.length} business case${unlinkedBusinessCases.length !== 1 ? "s" : ""} also linked`,
      });
    }
  };

  const unlinkConversationFromProject = async () => {
    if (!currentConversationId || !currentProject) return;

    await supabase
      .from("conversations")
      .update({ project_id: null, updated_at: new Date().toISOString() })
      .eq("id", currentConversationId);

    setCurrentProject(null);
    setCurrentProjectStats(null);

    toast({
      title: "Removed project context",
      description: "This conversation is no longer linked to a project.",
    });
  };

  const sendToAI = async (messagesToSend: Message[]) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("bobo-chat", {
        body: { messages: messagesToSend },
      });
      if (error) throw error;

      const nextMessages: Message[] = [
        ...messagesToSend,
        { role: "assistant", content: data.response },
      ];
      setMessages(nextMessages);

      // Check if this is a business case response and save it
      if (
        data.response.toLowerCase().includes("business case") &&
        data.response.toLowerCase().includes("roi")
      ) {
        await saveBusinessCaseFromResponse(data.response, messagesToSend[messagesToSend.length - 1]?.content || "");
      }

      // If we're in project context, refresh banner stats after AI response (quotes/business cases may have been saved)
      if (currentProject) {
        const stats = await fetchProjectStats(currentProject.id);
        setCurrentProjectStats(stats);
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

  const handleNewChat = async () => {
    if (messages.length > 1) {
      await saveConversation();
    }
    setMessages([INITIAL_MESSAGE]);
    setCurrentConversationId(null);
    setQuoteSummary(null);
    setShowQuoteView(false);
    setCurrentProject(null);
    setCurrentProjectStats(null);
  };

  // Handle closing BoBo - return to quote if we came from one
  const handleClose = () => {
    if (continuationQuoteId && onCloseReturnToQuote) {
      onCloseReturnToQuote(continuationQuoteId);
    } else {
      onClose();
    }
  };

  const handleSelectConversation = async (conversation: Conversation) => {
    setMessages(conversation.messages);
    setCurrentConversationId(conversation.id);
    setShowQuoteView(false);
    await hydrateProjectContextFromConversation(conversation.id);
  };

  const handleConversationsLoaded = (loadedConversations: Conversation[]) => {
    setConversations(loadedConversations);
  };

  const handleSendMessage = async (messageText: string) => {
    if (!messageText.trim() || loading) return;

    const userMessage = messageText.trim();

    const messagesToSend: Message[] = [...messages, { role: "user", content: userMessage }];
    setMessages(messagesToSend);

    // If user mentions a project and we don't already have project context, resolve it first.
    if (!currentProject) {
      const candidateProjectName = extractProjectName(userMessage);
      if (candidateProjectName) {
        try {
          const matches = await findProjectMatches(candidateProjectName);
          setProjectLinkQuery(candidateProjectName);
          setProjectLinkMatches(matches);
          setProjectLinkDialogOpen(true);
          setPendingSendAfterLink(true);
          return;
        } catch (e) {
          console.error("Project lookup error:", e);
        }
      }
    }

    await sendToAI(messagesToSend);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput("");
    await handleSendMessage(msg);
  };

  const handleConfirmLinkProject = async (project: ProjectMatch) => {
    setProjectLinkDialogOpen(false);

    const conversationId = await ensureConversationExists(messages);
    if (!conversationId) {
      toast({
        title: "Couldn't link project",
        description: "Please sign in again and retry.",
        variant: "destructive",
      });
      setPendingSendAfterLink(false);
      return;
    }

    await linkConversationToProject(project, conversationId);

    setCurrentProject({
      id: project.id,
      name: project.name,
      status: project.status,
      budget_allocated: project.budget_allocated,
    });

    const stats = await fetchProjectStats(project.id);
    setCurrentProjectStats(stats);

    toast({
      title: `✓ Conversation added to ${project.name}`,
      description: "Future quotes and business cases from this chat will be linked automatically.",
    });

    if (pendingSendAfterLink) {
      setPendingSendAfterLink(false);
      await sendToAI(messages);
    }
  };

  const handleDeleteCurrentChat = async () => {
    if (!currentConversationId) {
      // No saved conversation, just clear local state
      handleNewChat();
      setShowDeleteConfirm(false);
      return;
    }

    setIsDeletingChat(true);

    try {
      // Step 1: Delete quotes linked to this conversation
      const { error: quotesError } = await supabase
        .from("quotes")
        .delete()
        .eq("conversation_id", currentConversationId);

      if (quotesError) {
        console.error("Error deleting quotes:", quotesError);
      }

      // Step 2: Delete business cases (if linked via quote)
      // Business cases don't have direct conversation_id, skip this

      // Step 3: Delete the conversation itself
      const { error } = await supabase
        .from("conversations")
        .delete()
        .eq("id", currentConversationId);

      if (error) {
        throw error;
      }

      // Remove from local state and notify sidebar
      const deletedId = currentConversationId;
      setConversations((prev) => prev.filter((c) => c.id !== deletedId));
      setDeletedConversationId(deletedId);

      toast({
        title: "Chat Deleted",
        description: "The conversation has been removed.",
      });

      // Reset to new chat
      handleNewChat();
    } catch (error) {
      console.error("Error deleting chat:", error);
      toast({
        title: "Error",
        description: "Failed to delete chat. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeletingChat(false);
      setShowDeleteConfirm(false);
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
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        toast({
          title: "Sign in required",
          description: "Please sign in to save quotes.",
          variant: "destructive",
        });
        return;
      }

      // Ensure conversation exists so we can link the quote
      const conversationId = await ensureConversationExists(messages);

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
        project_id: currentProject?.id ?? null,
        conversation_id: conversationId ?? null,
      });

      if (error) throw error;

      toast({
        title: "Quote saved!",
        description: currentProject
          ? `Quote ${quoteNumber} added to ${currentProject.name}.`
          : `Quote ${quoteNumber} has been saved to your dashboard.`,
      });

      if (currentProject) {
        const stats = await fetchProjectStats(currentProject.id);
        setCurrentProjectStats(stats);
      }
    } catch (error: any) {
      console.error("Save quote error:", error);
      toast({
        title: "Error",
        description: "Failed to save quote. Please try again.",
        variant: "destructive",
      });
    }
  };

  const saveBusinessCaseFromResponse = async (response: string, userPrompt: string) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    const roiMatch = response.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:ROI|return on investment)/i);
    const investmentMatch = response.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:investment|cost|price)/i);
    const savingsMatch = response.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:savings?|annually|per year)/i);

    const roi = roiMatch ? parseFloat(roiMatch[1]) : 0;
    const investment = investmentMatch ? parseFloat(investmentMatch[1].replace(/,/g, "")) : 0;
    const savings = savingsMatch ? parseFloat(savingsMatch[1].replace(/,/g, "")) : 0;

    const projectName = userPrompt.length > 50 ? userPrompt.substring(0, 50) + "..." : userPrompt;

    try {
      const { error } = await supabase.from("business_cases").insert({
        user_id: session.user.id,
        project_name: `Business Case: ${projectName}`,
        status: "draft",
        total_investment: investment,
        annual_savings: savings,
        roi_percentage: roi,
        executive_summary: response.substring(0, 1000),
        project_id: currentProject?.id ?? null,
      });

      if (!error) {
        toast({
          title: currentProject ? `✓ Business case added to ${currentProject.name}` : "Business case saved!",
          description: "View it in the Business Cases dashboard.",
        });

        if (currentProject) {
          const stats = await fetchProjectStats(currentProject.id);
          setCurrentProjectStats(stats);
        }
      }
    } catch (error) {
      console.error("Error saving business case:", error);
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
            <Button variant="ghost" size="icon" onClick={handleClose}>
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

  // Mobile Layout
  if (isMobile) {
    return (
      <>
        <div className="fixed inset-0 bg-background z-50 flex flex-col mobile-chat-container">
          {/* Mobile Header */}
          <MobileChatHeader
            onBack={onClose}
            onMenuOpen={() => setShowMobileSidebar(true)}
          />

          {/* Project Banner */}
          {currentProject && (
            <ProjectContextBanner
              project={currentProject}
              stats={currentProjectStats}
              onViewProject={() => {
                navigate("/projects");
                onClose();
              }}
              onUnlink={unlinkConversationFromProject}
            />
          )}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 bg-muted/30">
            <div className="flex flex-col gap-3">
              {messages.map((message, index) => (
                <MobileMessageBubble key={index} message={message} />
              ))}
              {loading && <MobileTypingIndicator />}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Quote Options Prompt */}
          {hasQuoteOptions && !loading && (
            <div className="mx-4 mb-2 p-3 bg-primary/5 border border-primary/20 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">
                  {quoteSummary!.recommendations.length} options
                </span>
              </div>
              <Button size="sm" onClick={handleViewQuotes}>
                View Quotes
              </Button>
            </div>
          )}

          {/* Mobile Input */}
          <MobileChatInput
            onSend={handleSendMessage}
            disabled={loading}
          />
        </div>

        {/* Mobile Sidebar */}
        <MobileChatSidebar
          isOpen={showMobileSidebar}
          onClose={() => setShowMobileSidebar(false)}
          onNewChat={() => {
            handleNewChat();
            setShowMobileSidebar(false);
          }}
          onSelectConversation={(conv) => {
            handleSelectConversation(conv);
            setShowMobileSidebar(false);
          }}
          activeConversationId={currentConversationId}
          deletedConversationId={deletedConversationId}
        />

        {/* Dialogs */}
        <Dialog open={projectLinkDialogOpen} onOpenChange={setProjectLinkDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Link to project?</DialogTitle>
              <DialogDescription>
                Detected project: <span className="font-medium">{projectLinkQuery}</span>
              </DialogDescription>
            </DialogHeader>
            {projectLinkMatches.length === 0 ? (
              <p className="text-sm text-muted-foreground">No matching project found.</p>
            ) : (
              <div className="space-y-2">
                {projectLinkMatches.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    className="w-full text-left rounded-md border p-3 hover:bg-muted transition-colors"
                    onClick={() => handleConfirmLinkProject(p)}
                  >
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground">Match {p.score}%</div>
                  </button>
                ))}
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setProjectLinkDialogOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete all messages and quotes in this chat.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeletingChat}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteCurrentChat}
                disabled={isDeletingChat}
                className="bg-destructive text-destructive-foreground"
              >
                {isDeletingChat ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  // Desktop Layout - Show chat view with sidebar
  return (
    <>
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-5xl h-[700px] flex shadow-strong border-none overflow-hidden">
          {/* Chat History Sidebar */}
          <ChatHistorySidebar
            activeConversationId={currentConversationId}
            onSelectConversation={handleSelectConversation}
            onNewChat={handleNewChat}
            onConversationsLoaded={handleConversationsLoaded}
            deletedConversationId={deletedConversationId}
          />

          {/* Main Chat Area */}
          <div className="flex-1 flex flex-col">
            {currentProject && (
              <ProjectContextBanner
                project={currentProject}
                stats={currentProjectStats}
                onViewProject={() => {
                  navigate("/projects");
                  onClose();
                }}
                onUnlink={unlinkConversationFromProject}
              />
            )}

            <CardHeader className="flex-row items-center justify-between space-y-0 pb-4 border-b">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-hero rounded-full flex items-center justify-center">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle>BoBo AI</CardTitle>
                  <p className="text-sm text-muted-foreground">Your Technology Advisor</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hasQuoteOptions && (
                  <Button variant="outline" size="sm" onClick={handleViewQuotes} className="gap-2">
                    <LayoutGrid className="w-4 h-4" />
                    View Quotes
                  </Button>
                )}
                {/* Chat options menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Conversation
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="ghost" size="icon" onClick={handleClose}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </CardHeader>

            <ScrollArea className="flex-1 p-6">
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex gap-3",
                      message.role === "user" ? "justify-end" : "justify-start",
                      message.role === "system" && "justify-center"
                    )}
                  >
                    {message.role === "assistant" && (
                      <div className="w-8 h-8 bg-gradient-hero rounded-full flex items-center justify-center flex-shrink-0">
                        <Bot className="w-5 h-5 text-white" />
                      </div>
                    )}
                    {message.role === "system" && (
                      <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-white" />
                      </div>
                    )}
                    <div
                      className={cn(
                        "max-w-[80%] rounded-lg p-4",
                        message.role === "user" && "bg-primary text-primary-foreground",
                        message.role === "assistant" && "bg-muted",
                        message.role === "system" && "bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800"
                      )}
                    >
                      {message.role === "system" ? (
                        <div className="text-sm whitespace-pre-wrap prose prose-sm dark:prose-invert max-w-none">
                          {message.content.split('\n').map((line, lineIndex) => {
                            // Parse bold markdown
                            const parts = line.split(/(\*\*[^*]+\*\*)/g);
                            return (
                              <p key={lineIndex} className="mb-1 last:mb-0">
                                {parts.map((part, partIndex) => {
                                  if (part.startsWith('**') && part.endsWith('**')) {
                                    return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
                                  }
                                  return part;
                                })}
                              </p>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      )}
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
                    {quoteSummary!.recommendations.length} options ready to compare
                  </span>
                </div>
                <Button size="sm" onClick={handleViewQuotes} className="gap-2">
                  View Quote Cards
                </Button>
              </div>
            )}

            <CardContent className="border-t pt-4 space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="Ask BoBo about technology products..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  disabled={loading}
                />
                <Button onClick={handleSend} disabled={loading || !input.trim()} className="bg-gradient-hero">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex justify-center">
                <PreSalesHelpLink 
                  sourcePage="bobo-chat"
                  wizardContext={{ 
                    conversationId: currentConversationId,
                    projectName: currentProject?.name,
                    messageCount: messages.length 
                  }}
                />
              </div>
            </CardContent>
          </div>
        </Card>
      </div>

      <Dialog open={projectLinkDialogOpen} onOpenChange={setProjectLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link this conversation to a project?</DialogTitle>
            <DialogDescription>
              I detected a project reference: <span className="font-medium">{projectLinkQuery}</span>. Choose the correct project to link.
            </DialogDescription>
          </DialogHeader>

          {projectLinkMatches.length === 0 ? (
            <div className="text-sm">
              <p className="mb-2">I couldn’t find a matching project.</p>
              <p className="text-muted-foreground">
                Try using “project called …” or create the project first.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {projectLinkMatches.slice(0, 3).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="w-full text-left rounded-md border p-3 hover:bg-muted transition-colors"
                  onClick={() => handleConfirmLinkProject(p)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground truncate">Status: {p.status}</div>
                    </div>
                    <Badge variant="secondary">Match {p.score}%</Badge>
                  </div>
                </button>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setProjectLinkDialogOpen(false);
                setPendingSendAfterLink(false);
              }}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <span className="block">
                Are you sure you want to delete this conversation?
              </span>
              <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 text-sm">
                <strong className="text-destructive block mb-2">⚠️ This action cannot be undone</strong>
                <p className="text-muted-foreground mb-2">This will permanently delete:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li>All messages in this conversation</li>
                  <li>Any quotes generated in this chat</li>
                  <li>Links to projects (if any)</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingChat}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCurrentChat}
              disabled={isDeletingChat}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeletingChat ? "Deleting..." : "Delete Conversation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

