import { ChevronLeft, MoreVertical, Sparkles, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileChatHeaderProps {
  onBack: () => void;
  onMenuOpen: () => void;
  title?: string;
}

export const MobileChatHeader = ({ onBack, onMenuOpen, title = "BoBo AI" }: MobileChatHeaderProps) => {
  return (
    <header className="flex items-center justify-between px-2 py-3 bg-card border-b border-border sticky top-0 z-50 min-h-[56px] safe-area-top">
      {/* Back button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onBack}
        className="h-10 w-10 rounded-full"
        aria-label="Go back"
      >
        <ChevronLeft className="w-6 h-6" />
      </Button>

      {/* Title with avatar */}
      <div className="flex items-center gap-2 flex-1 justify-center">
        <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
        <h1 className="text-base font-semibold text-foreground">{title}</h1>
      </div>

      {/* Menu button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuOpen}
        className="h-10 w-10 rounded-full"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </Button>
    </header>
  );
};
