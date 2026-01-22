import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface DashboardBoBoInputProps {
  onChatStarted?: (conversationId: string) => void;
}

const QUICK_ACTIONS = [
  { label: "💻 Show me laptop quotes", prompt: "Show me laptop quotes for my team" },
  { label: "📁 Create a new project", prompt: "Help me create a new IT project" },
  { label: "📊 Generate a business case", prompt: "Generate a business case for new technology" },
];

export const DashboardBoBoInput = ({ onChatStarted }: DashboardBoBoInputProps) => {
  const [message, setMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSendMessage = async () => {
    if (!message.trim() || isProcessing) return;

    setIsProcessing(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Sign in required",
          description: "Please sign in to chat with BoBo.",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      // Create a new conversation with the initial message
      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          user_id: session.user.id,
          messages: [
            {
              role: "assistant",
              content: "Hi! I'm BoBo, your AI technology advisor. I'm here to help you find the perfect technology solutions for your business. What are you looking for today?",
            },
            { role: "user", content: message.trim() },
          ],
        })
        .select()
        .single();

      if (convError) throw convError;

      // Navigate to full chat with this conversation
      if (onChatStarted) {
        onChatStarted(conversation.id);
      }

      toast({
        title: "Opening chat...",
        description: "BoBo is preparing your response.",
      });

      setMessage("");
    } catch (error: any) {
      console.error("Error starting chat:", error);
      toast({
        title: "Error",
        description: "Failed to start chat. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQuickAction = (prompt: string) => {
    setMessage(prompt);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-medium border border-border">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-secondary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">BoBo AI</h3>
          <p className="text-sm text-muted-foreground">Always available to help</p>
        </div>
      </div>

      {/* Chat Input */}
      <div className="flex gap-3 mb-5">
        <Input
          ref={inputRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me anything... 'Show me laptop quotes' or 'Create a project'"
          className="flex-1 h-12 text-base"
          disabled={isProcessing}
        />
        <Button
          onClick={handleSendMessage}
          disabled={!message.trim() || isProcessing}
          className="h-12 px-6 bg-secondary hover:bg-secondary/90 text-secondary-foreground"
        >
          {isProcessing ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="border-t border-border pt-4">
        <p className="text-sm text-muted-foreground mb-3">Or try these quick actions:</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.label}
              onClick={() => handleQuickAction(action.prompt)}
              className="px-4 py-2 text-sm bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground rounded-lg border border-border transition-all hover:-translate-y-0.5"
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
