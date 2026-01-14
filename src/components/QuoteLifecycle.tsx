import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  FileText,
  Search,
  CheckCircle,
  UserCheck,
  ShoppingCart,
  XCircle,
  ChevronDown,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type QuoteStage = "received" | "evaluating" | "validated" | "approval" | "procure" | "expired";

export interface StageHistoryEntry {
  stage: QuoteStage;
  changedAt: string;
  changedBy?: string;
  note?: string;
}

export const stageConfig: Record<QuoteStage, {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  bgClass: string;
  textClass: string;
  borderClass: string;
}> = {
  received: {
    label: "Received",
    description: "Quote received from NXT",
    icon: FileText,
    bgClass: "bg-blue-500/10",
    textClass: "text-blue-600",
    borderClass: "border-blue-500/20",
  },
  evaluating: {
    label: "Evaluating",
    description: "Under review",
    icon: Search,
    bgClass: "bg-purple-500/10",
    textClass: "text-purple-600",
    borderClass: "border-purple-500/20",
  },
  validated: {
    label: "Validated",
    description: "Requirements validated",
    icon: CheckCircle,
    bgClass: "bg-teal-500/10",
    textClass: "text-teal-600",
    borderClass: "border-teal-500/20",
  },
  approval: {
    label: "Approval",
    description: "Awaiting approval",
    icon: UserCheck,
    bgClass: "bg-amber-500/10",
    textClass: "text-amber-600",
    borderClass: "border-amber-500/20",
  },
  procure: {
    label: "Procure",
    description: "Ready to purchase",
    icon: ShoppingCart,
    bgClass: "bg-emerald-500/10",
    textClass: "text-emerald-600",
    borderClass: "border-emerald-500/20",
  },
  expired: {
    label: "Expired",
    description: "Quote expired",
    icon: XCircle,
    bgClass: "bg-destructive/10",
    textClass: "text-destructive",
    borderClass: "border-destructive/20",
  },
};

const stageOrder: QuoteStage[] = ["received", "evaluating", "validated", "approval", "procure"];

interface StageBadgeProps {
  stage: QuoteStage;
  size?: "sm" | "md" | "lg";
}

export const StageBadge = ({ stage, size = "md" }: StageBadgeProps) => {
  const config = stageConfig[stage];
  const Icon = config.icon;

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5",
  };

  return (
    <Badge
      className={cn(
        config.bgClass,
        config.textClass,
        config.borderClass,
        "border flex items-center gap-1.5 font-medium",
        sizeClasses[size]
      )}
    >
      <Icon className={cn(size === "sm" ? "w-3 h-3" : size === "lg" ? "w-5 h-5" : "w-4 h-4")} />
      {config.label}
    </Badge>
  );
};

interface ExpirationBadgeProps {
  expiresAt: string;
  stage: QuoteStage;
  className?: string;
}

export const ExpirationBadge = ({ expiresAt, stage, className }: ExpirationBadgeProps) => {
  const now = new Date();
  const expDate = new Date(expiresAt);
  const daysRemaining = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (stage === "expired" || daysRemaining < 0) {
    const daysAgo = Math.abs(daysRemaining);
    return (
      <span className={cn("flex items-center gap-1 text-destructive font-medium", className)}>
        <XCircle className="w-4 h-4" />
        Expired {daysAgo} day{daysAgo !== 1 ? "s" : ""} ago
      </span>
    );
  }

  if (stage === "procure") {
    return (
      <span className={cn("flex items-center gap-1 text-emerald-600", className)}>
        <CheckCircle className="w-4 h-4" />
        Active purchase
      </span>
    );
  }

  if (daysRemaining <= 7) {
    return (
      <span className={cn("flex items-center gap-1 text-amber-600 font-medium", className)}>
        <AlertTriangle className="w-4 h-4" />
        {stage === "approval" ? "URGENT: " : ""}Expires in {daysRemaining} day{daysRemaining !== 1 ? "s" : ""}
      </span>
    );
  }

  return (
    <span className={cn("flex items-center gap-1 text-muted-foreground", className)}>
      <Clock className="w-4 h-4" />
      Expires in {daysRemaining} days
    </span>
  );
};

interface StageChangeDropdownProps {
  currentStage: QuoteStage;
  onStageChange: (stage: QuoteStage, note?: string) => void;
  disabled?: boolean;
}

export const StageChangeDropdown = ({
  currentStage,
  onStageChange,
  disabled = false,
}: StageChangeDropdownProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<QuoteStage | null>(null);
  const [note, setNote] = useState("");

  const currentIndex = stageOrder.indexOf(currentStage);

  const handleStageSelect = (stage: QuoteStage) => {
    setSelectedStage(stage);
    setIsDialogOpen(true);
  };

  const handleConfirm = () => {
    if (selectedStage) {
      onStageChange(selectedStage, note.trim() || undefined);
      setIsDialogOpen(false);
      setNote("");
      setSelectedStage(null);
    }
  };

  if (currentStage === "expired") {
    return null;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={disabled}>
            Change Status
            <ChevronDown className="w-4 h-4 ml-1" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {stageOrder.map((stage, index) => {
            const config = stageConfig[stage];
            const Icon = config.icon;
            const isCurrentOrPast = index <= currentIndex;
            const isCurrent = stage === currentStage;

            return (
              <DropdownMenuItem
                key={stage}
                disabled={isCurrentOrPast}
                onClick={() => !isCurrentOrPast && handleStageSelect(stage)}
                className={cn(
                  "flex items-center gap-2",
                  isCurrent && "bg-muted font-medium",
                  isCurrentOrPast && !isCurrent && "opacity-50"
                )}
              >
                <Icon className={cn("w-4 h-4", config.textClass)} />
                <span>{config.label}</span>
                {isCurrent && <span className="ml-auto text-xs text-muted-foreground">Current</span>}
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuItem
            onClick={() => handleStageSelect("expired")}
            className="flex items-center gap-2 text-destructive"
          >
            <XCircle className="w-4 h-4" />
            <span>Mark as Expired</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change Quote Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3">
              <span className="text-muted-foreground">From:</span>
              <StageBadge stage={currentStage} />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-muted-foreground">To:</span>
              {selectedStage && <StageBadge stage={selectedStage} />}
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Add a note (optional)</Label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Reviewed with team, moving to next stage"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Update Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

interface StageTimelineProps {
  stageHistory: StageHistoryEntry[];
  currentStage: QuoteStage;
}

export const StageTimeline = ({ stageHistory, currentStage }: StageTimelineProps) => {
  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const allStages: QuoteStage[] = ["received", "evaluating", "validated", "approval", "procure"];
  const historyMap = new Map(stageHistory.map((h) => [h.stage, h]));
  const currentIndex = allStages.indexOf(currentStage);

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium">Stage History</h4>
      <div className="space-y-3">
        {allStages.map((stage, index) => {
          const config = stageConfig[stage];
          const Icon = config.icon;
          const history = historyMap.get(stage);
          const isPast = index < currentIndex || (index === currentIndex && stage === currentStage);
          const isCurrent = stage === currentStage && currentStage !== "expired";
          const isFuture = index > currentIndex;

          return (
            <div key={stage} className="flex items-start gap-3">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                  isPast ? config.bgClass : "bg-muted",
                  isCurrent && "ring-2 ring-offset-2",
                  isCurrent && config.borderClass.replace("border-", "ring-")
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4",
                    isPast ? config.textClass : "text-muted-foreground"
                  )}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "font-medium",
                      isPast ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {config.label}
                  </span>
                  {isCurrent && (
                    <Badge variant="outline" className="text-xs">
                      Current
                    </Badge>
                  )}
                </div>
                {history ? (
                  <div className="text-sm text-muted-foreground">
                    <p>{formatDateTime(history.changedAt)}</p>
                    {history.note && (
                      <p className="italic mt-1">"{history.note}"</p>
                    )}
                  </div>
                ) : isFuture ? (
                  <p className="text-sm text-muted-foreground">Not yet reached</p>
                ) : null}
              </div>
            </div>
          );
        })}

        {currentStage === "expired" && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-destructive/10 ring-2 ring-offset-2 ring-destructive/20">
              <XCircle className="w-4 h-4 text-destructive" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-medium text-destructive">Expired</span>
              {historyMap.get("expired") && (
                <p className="text-sm text-muted-foreground">
                  {formatDateTime(historyMap.get("expired")!.changedAt)}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
