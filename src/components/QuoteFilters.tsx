import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Search, ArrowUpDown, RefreshCw } from "lucide-react";
import { QuoteStage, stageConfig } from "./QuoteLifecycle";
import { cn } from "@/lib/utils";

export type StageFilter = "all" | "active" | "awaiting_approval" | "ready_to_purchase" | "expired" | "renewals";
export type SortOption = "expires_at" | "created_at" | "total_amount" | "stage";

interface QuoteFiltersProps {
  activeFilter: StageFilter;
  onFilterChange: (filter: StageFilter) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  quoteCounts: Record<StageFilter, number>;
}

const filterConfig: Record<StageFilter, { label: string; stages?: QuoteStage[] }> = {
  all: { label: "All Quotes" },
  active: {
    label: "Active",
    stages: ["received", "evaluating", "validated", "approval", "procure"],
  },
  awaiting_approval: {
    label: "Awaiting Approval",
    stages: ["approval"],
  },
  ready_to_purchase: {
    label: "Ready to Purchase",
    stages: ["procure"],
  },
  expired: {
    label: "Expired",
    stages: ["expired"],
  },
  renewals: {
    label: "Renewals",
  },
};

export const QuoteFilters = ({
  activeFilter,
  onFilterChange,
  sortBy,
  onSortChange,
  searchQuery,
  onSearchChange,
  quoteCounts,
}: QuoteFiltersProps) => {
  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search quotes..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Filter Buttons */}
      <div className="flex flex-wrap gap-2">
        {(Object.entries(filterConfig) as [StageFilter, typeof filterConfig[StageFilter]][]).map(
          ([key, config]) => {
            const count = quoteCounts[key];
            const isActive = activeFilter === key;

            return (
              <Button
                key={key}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => onFilterChange(key)}
                className={cn(
                  "gap-1.5",
                  isActive && "bg-gradient-hero border-0"
                )}
              >
                {key === "renewals" && <RefreshCw className="w-3 h-3" />}
                {config.label}
                {count > 0 && (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "ml-1 h-5 min-w-5 px-1.5 text-xs",
                      isActive ? "bg-white/20 text-white" : "bg-muted"
                    )}
                  >
                    {count}
                  </Badge>
                )}
              </Button>
            );
          }
        )}
      </div>

      {/* Sort Dropdown */}
      <div className="flex items-center gap-2">
        <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Sort by:</span>
        <Select value={sortBy} onValueChange={(v) => onSortChange(v as SortOption)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="expires_at">Expiration Date</SelectItem>
            <SelectItem value="created_at">Created Date</SelectItem>
            <SelectItem value="total_amount">Total Amount</SelectItem>
            <SelectItem value="stage">Stage</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export const getFilteredQuotes = <T extends { stage: QuoteStage; is_renewal?: boolean }>(
  quotes: T[],
  filter: StageFilter
): T[] => {
  const config = filterConfig[filter];

  if (filter === "all") return quotes;
  if (filter === "renewals") return quotes.filter((q) => q.is_renewal);
  if (config.stages) {
    return quotes.filter((q) => config.stages!.includes(q.stage));
  }
  return quotes;
};

export const getSortedQuotes = <
  T extends { expires_at: string; created_at: string; total_amount: number; stage: QuoteStage }
>(
  quotes: T[],
  sortBy: SortOption
): T[] => {
  const stageOrder: QuoteStage[] = ["received", "evaluating", "validated", "approval", "procure", "expired"];

  return [...quotes].sort((a, b) => {
    switch (sortBy) {
      case "expires_at":
        return new Date(a.expires_at).getTime() - new Date(b.expires_at).getTime();
      case "created_at":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "total_amount":
        return b.total_amount - a.total_amount;
      case "stage":
        return stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage);
      default:
        return 0;
    }
  });
};
