import { Sparkles, User, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: {
    type?: string;
    [key: string]: string | number | boolean | undefined;
  };
}

interface MobileMessageBubbleProps {
  message: Message;
  timestamp?: string;
}

export const MobileMessageBubble = ({ message, timestamp }: MobileMessageBubbleProps) => {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  return (
    <div
      className={cn(
        "flex gap-2 max-w-[85%] animate-fade-in",
        isUser ? "self-end flex-row-reverse" : "self-start",
        isSystem && "self-center"
      )}
    >
      {/* Avatar - for assistant and system messages */}
      {!isUser && (
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
          isSystem ? "bg-amber-500" : "bg-gradient-to-br from-primary to-secondary"
        )}>
          {isSystem ? (
            <Bell className="w-4 h-4 text-white" />
          ) : (
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          )}
        </div>
      )}

      {/* Message bubble */}
      <div
        className={cn(
          "px-4 py-3 rounded-2xl",
          isUser && "bg-primary text-primary-foreground rounded-br-md",
          !isUser && !isSystem && "bg-card border border-border text-foreground rounded-bl-md",
          isSystem && "bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-foreground rounded-lg"
        )}
      >
        {isSystem ? (
          <div className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content.split('\n').map((line, lineIndex) => {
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
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}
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

export type { Message };
