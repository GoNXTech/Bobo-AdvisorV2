import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MessageSquare, Trash2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Json } from "@/integrations/supabase/types";

interface Message {
  role: "user" | "assistant";
  content: string;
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
}

export const ChatHistorySidebar = ({
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onConversationsLoaded,
}: ChatHistorySidebarProps) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversations();
  }, []);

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

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const { error } = await supabase.from("conversations").delete().eq("id", id);
    if (!error) {
      setConversations((prev) => prev.filter((c) => c.id !== id));
    }
  };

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
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => handleDelete(e, conv.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export type { Conversation, Message };
