import { Sparkles, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface MobileMessageBubbleProps {
  message: Message;
  timestamp?: string;
}

export const MobileMessageBubble = ({ message, timestamp }: MobileMessageBubbleProps) => {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex gap-2 max-w-[85%] animate-fade-in",
        isUser ? "self-end flex-row-reverse" : "self-start"
      )}
    >
      {/* Avatar - only for assistant */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
      )}

      {/* Message bubble */}
      <div
        className={cn(
          "px-4 py-3 rounded-2xl",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-card border border-border text-foreground rounded-bl-md"
        )}
      >
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>
        {timestamp && (
          <span
            className={cn(
              "block text-[11px] mt-1.5",
              isUser ? "text-primary-foreground/70 text-right" : "text-muted-foreground"
            )}
          >
            {timestamp}
          </span>
        )}
      </div>
    </div>
  );
};
