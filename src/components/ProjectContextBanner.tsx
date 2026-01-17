import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FolderKanban, ExternalLink, Unlink2 } from "lucide-react";

export interface ProjectContextStats {
  conversationCount: number;
  quoteCount: number;
  totalCost: number;
  budgetAllocated: number | null;
}

export interface ProjectContextProject {
  id: string;
  name: string;
  status: string;
  budget_allocated: number | null;
}

interface ProjectContextBannerProps {
  project: ProjectContextProject;
  stats: ProjectContextStats | null;
  onViewProject: () => void;
  onUnlink: () => void;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);

export function ProjectContextBanner({
  project,
  stats,
  onViewProject,
  onUnlink,
}: ProjectContextBannerProps) {
  const budgetAllocated = stats?.budgetAllocated ?? project.budget_allocated;

  return (
    <div className="border-b bg-card/60 backdrop-blur supports-[backdrop-filter]:bg-card/50">
      <div className="px-6 py-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
              <FolderKanban className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold truncate">Project: {project.name}</div>
              <div className="text-xs text-muted-foreground truncate">
                Status: {project.status}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="outline" size="sm" className="gap-2" onClick={onViewProject}>
              <ExternalLink className="h-4 w-4" />
              View Project
            </Button>
            <Button variant="ghost" size="sm" className="gap-2" onClick={onUnlink}>
              <Unlink2 className="h-4 w-4" />
              Remove
            </Button>
          </div>
        </div>

        {stats && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              Budget: {budgetAllocated ? formatCurrency(budgetAllocated) : "—"}
            </Badge>
            <Badge variant="secondary">
              {stats.conversationCount} conversation{stats.conversationCount !== 1 ? "s" : ""}
            </Badge>
            <Badge variant="secondary">
              {stats.quoteCount} quote{stats.quoteCount !== 1 ? "s" : ""}
            </Badge>
            <Badge variant="secondary">Total: {formatCurrency(stats.totalCost)}</Badge>
          </div>
        )}
      </div>
    </div>
  );
}
