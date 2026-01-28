import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MessageSquare, Trash2, Clock, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { Json } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";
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

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: {
    type?: string;
    [key: string]: string | number | boolean | undefined;
  };
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  created_at: string;
  updated_at: string;
}

interface ChatHistorySidebarProps {
  activeConversationId: string | null;
  onSelectConversation: (conversation: Conversation) => void;
  onNewChat: () => void;
  onConversationsLoaded?: (conversations: Conversation[]) => void;
  onConversationDeleted?: (conversationId: string) => void;
  deletedConversationId?: string | null;
}

export const ChatHistorySidebar = ({
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onConversationsLoaded,
  onConversationDeleted,
  deletedConversationId,
}: ChatHistorySidebarProps) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadConversations();
  }, []);

  // Listen for external deletion (from chat header)
  useEffect(() => {
    if (deletedConversationId) {
      setConversations((prev) => prev.filter((c) => c.id !== deletedConversationId));
    }
  }, [deletedConversationId]);

  const loadConversations = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("user_id", session.user.id)
      .order("updated_at", { ascending: false })
      .limit(10);

    if (!error && data) {
      const parsed = data.map((conv) => ({
        id: conv.id,
        title: getConversationTitle(conv.messages as unknown as Message[]),
        messages: conv.messages as unknown as Message[],
        created_at: conv.created_at || "",
        updated_at: conv.updated_at || "",
      }));
      setConversations(parsed);
      onConversationsLoaded?.(parsed);
    }
    setLoading(false);
  };

  const getConversationTitle = (messages: Message[]): string => {
    const firstUserMessage = messages.find((m) => m.role === "user");
    if (firstUserMessage) {
      const content = firstUserMessage.content;
      return content.length > 40 ? content.substring(0, 40) + "..." : content;
    }
    return "New Chat";
  };

  const getLastMessage = (messages: Message[]): string => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage) {
      const content = lastMessage.content;
      return content.length > 50 ? content.substring(0, 50) + "..." : content;
    }
    return "";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmId) return;
    
    setIsDeleting(true);
    
    try {
      // Step 1: Delete quotes linked to this conversation
      const { error: quotesError } = await supabase
        .from("quotes")
        .delete()
        .eq("conversation_id", deleteConfirmId);

      if (quotesError) {
        console.error("Error deleting quotes:", quotesError);
      }

      // Step 2: Delete business cases linked to this conversation
      const { error: businessCasesError } = await supabase
        .from("business_cases")
        .delete()
        .eq("related_quote_id", deleteConfirmId);

      if (businessCasesError) {
        console.error("Error deleting business cases:", businessCasesError);
      }

      // Step 3: Delete the conversation itself
      const { error } = await supabase
        .from("conversations")
        .delete()
        .eq("id", deleteConfirmId);

      if (error) {
        throw error;
      }

      setConversations((prev) => prev.filter((c) => c.id !== deleteConfirmId));
      
      toast({
        title: "Chat Deleted",
        description: "The conversation and all associated data have been removed.",
      });
    } catch (error) {
      console.error("Error deleting chat:", error);
      toast({
        title: "Error",
        description: "Failed to delete chat. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
    }
  };

  const conversationToDelete = deleteConfirmId 
    ? conversations.find((c) => c.id === deleteConfirmId) 
    : null;

  return (
    <div className="w-64 border-r bg-muted/30 flex flex-col h-full">
      <div className="p-3 border-b">
        <Button onClick={onNewChat} className="w-full gap-2" size="sm">
          <Plus className="w-4 h-4" />
          New Chat
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {loading ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              Loading...
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              No chat history yet
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => onSelectConversation(conv)}
                className={cn(
                  "group p-3 rounded-lg cursor-pointer transition-all hover:bg-background",
                  activeConversationId === conv.id && "bg-background shadow-sm"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <MessageSquare className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <span className="text-sm font-medium truncate">
                        {conv.title}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {getLastMessage(conv.messages)}
                    </p>
                    <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{formatDate(conv.updated_at)}</span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem onClick={() => onSelectConversation(conv)}>
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Open Chat
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={(e) => handleDeleteClick(e, conv.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Chat
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <span className="block">
                Are you sure you want to delete "{conversationToDelete?.title || "this conversation"}"?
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
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Conversation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export type { Conversation, Message };
