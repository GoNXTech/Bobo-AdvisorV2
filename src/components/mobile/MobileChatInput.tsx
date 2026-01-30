import { useState, useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MobileChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export const MobileChatInput = ({ onSend, disabled, placeholder = "Message BoBo..." }: MobileChatInputProps) => {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [message]);

  const handleSend = () => {
    if (!message.trim() || disabled) return;
    onSend(message.trim());
    setMessage("");
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ctrl+Enter, Cmd+Enter, or Shift+Enter → Add new line
    if ((e.ctrlKey || e.metaKey || e.shiftKey) && e.key === 'Enter') {
      // Let default behavior add new line
      return;
    }
    
    // Enter alone → Send message
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="bg-card border-t border-border px-3 py-3 safe-area-bottom">
      <div className="flex items-end gap-2 bg-muted rounded-2xl px-3 py-2">
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className={cn(
            "flex-1 bg-transparent border-none outline-none resize-none",
            "text-base text-foreground placeholder:text-muted-foreground",
            "min-h-[24px] max-h-[120px] py-1",
            "disabled:opacity-50"
          )}
          style={{ fontSize: "16px" }} // Prevents iOS zoom
        />
        <Button
          onClick={handleSend}
          disabled={!message.trim() || disabled}
          size="icon"
          className={cn(
            "h-8 w-8 rounded-full flex-shrink-0 transition-all",
            message.trim() && !disabled
              ? "bg-primary hover:bg-primary/90"
              : "bg-muted-foreground/30"
          )}
        >
          {disabled ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
    </div>
  );
};
