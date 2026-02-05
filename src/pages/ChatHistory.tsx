import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, ChevronRight, Calendar, FolderOpen, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { BoBoChat } from "@/components/BoBoChat";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ConversationItem {
  id: string;
  title: string;
  preview: string;
  messageCount: number;
  lastMessage: string;
  projectName: string | null;
  projectId: string | null;
}

const ChatHistory = () => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [showBoBoChat, setShowBoBoChat] = useState(false);
  const [continuationQuoteId, setContinuationQuoteId] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    loadChatHistory();
  }, []);

  // Handle URL params for continuing conversation from quote
  useEffect(() => {
    const conversationParam = searchParams.get('conversation');
    const quoteParam = searchParams.get('quote');
    
    if (conversationParam) {
      // Clear URL params to avoid re-triggering
      setSearchParams({});
      
      // Set the quote ID for continuation context
      if (quoteParam) {
        setContinuationQuoteId(quoteParam);
      }
      
      // Open the chat with this conversation
      setSelectedConversationId(conversationParam);
      setShowBoBoChat(true);
      
      toast({
        title: "Continuing Conversation",
        description: "Picking up where you left off...",
      });
    }
  }, [searchParams, setSearchParams, toast]);

  const loadChatHistory = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        navigate("/auth");
        return;
      }

      // Get all conversations for the user
      const { data: conversationsData, error: conversationsError } = await supabase
        .from("conversations")
        .select("id, messages, created_at, updated_at, project_id")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false });

      if (conversationsError) throw conversationsError;

      // Get project names for conversations that have project_id
      const projectIds = conversationsData
        ?.filter(c => c.project_id)
        .map(c => c.project_id) || [];

      let projectsMap: Record<string, string> = {};
      
      if (projectIds.length > 0) {
        const { data: projects } = await supabase
          .from("projects")
          .select("id, name")
          .in("id", projectIds);

        if (projects) {
          projectsMap = projects.reduce((acc, p) => {
            acc[p.id] = p.name;
            return acc;
          }, {} as Record<string, string>);
        }
      }

      // Transform conversations data
      const transformedConversations: ConversationItem[] = (conversationsData || [])
        .filter(conv => {
          const messages = conv.messages as unknown as Message[];
          return messages && Array.isArray(messages) && messages.length > 0;
        })
        .map(conv => {
          const messages = conv.messages as unknown as Message[];
          const firstUserMessage = messages.find(m => m.role === "user");
          const title = firstUserMessage?.content?.substring(0, 50) || "New conversation";
          const preview = firstUserMessage?.content?.substring(0, 100) || "No messages";

          return {
            id: conv.id,
            title: title.length >= 50 ? title + "..." : title,
            preview: preview.length >= 100 ? preview + "..." : preview,
            messageCount: messages.length,
            lastMessage: conv.updated_at || conv.created_at,
            projectName: conv.project_id ? projectsMap[conv.project_id] || null : null,
            projectId: conv.project_id,
          };
        });

      setConversations(transformedConversations);
    } catch (error) {
      console.error("Error loading chat history:", error);
      toast({
        title: "Error",
        description: "Failed to load chat history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const handleConversationClick = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setShowBoBoChat(true);
  };

  const handleCloseBoBoChat = () => {
    setShowBoBoChat(false);
    setSelectedConversationId(null);
    setContinuationQuoteId(null);
    // Refresh the list in case conversation was updated
    loadChatHistory();
  };

  if (showBoBoChat) {
    return (
      <BoBoChat 
        onClose={handleCloseBoBoChat} 
        initialConversationId={selectedConversationId}
        continuationQuoteId={continuationQuoteId}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Chat History</h1>
              <p className="text-muted-foreground mt-1">
                {conversations.length} conversation{conversations.length !== 1 ? "s" : ""} with BoBo AI
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-20">
              <div className="w-10 h-10 border-4 border-muted border-t-primary rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading conversations...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && conversations.length === 0 && (
            <Card className="border-none shadow-soft">
              <CardContent className="text-center py-16">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
                  <MessageSquare className="w-10 h-10 text-muted-foreground" />
                </div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">No conversations yet</h2>
                <p className="text-muted-foreground mb-6">
                  Start a conversation with BoBo AI on your dashboard
                </p>
                <Button onClick={() => navigate("/dashboard")}>
                  Go to Dashboard
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Conversations List */}
          {!loading && conversations.length > 0 && (
            <div className="space-y-4">
              {conversations.map((conv) => (
                <Card
                  key={conv.id}
                  className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
                  onClick={() => handleConversationClick(conv.id)}
                >
                  <CardContent className="p-5 flex items-center gap-4">
                    {/* Icon */}
                    <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/70 rounded-full flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="w-6 h-6 text-primary-foreground" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <h3 className="font-semibold text-foreground truncate pr-4">
                          {conv.title}
                        </h3>
                        <span className="flex items-center gap-1 text-sm text-muted-foreground flex-shrink-0">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDate(conv.lastMessage)}
                        </span>
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
                        {conv.preview}
                      </p>

                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {conv.messageCount} messages
                        </span>
                        {conv.projectName && (
                          <span className="flex items-center gap-1">
                            <FolderOpen className="w-3.5 h-3.5" />
                            {conv.projectName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Arrow */}
                    <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatHistory;
