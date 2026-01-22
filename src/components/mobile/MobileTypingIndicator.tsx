import { Sparkles } from "lucide-react";

export const MobileTypingIndicator = () => {
  return (
    <div className="flex gap-2 self-start animate-fade-in">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0">
        <Sparkles className="w-4 h-4 text-primary-foreground" />
      </div>
      <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
        <div className="flex gap-1">
          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-[bounce_1.4s_ease-in-out_infinite]" />
          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-[bounce_1.4s_ease-in-out_0.2s_infinite]" />
          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-[bounce_1.4s_ease-in-out_0.4s_infinite]" />
        </div>
      </div>
    </div>
  );
};
