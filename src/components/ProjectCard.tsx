import { format, formatDistanceToNow } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ProjectStatusBadge, ProjectStatus } from "@/components/ProjectStatusBadge";
import { MessageSquare, FileText, Eye, MoreVertical, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  status_history: unknown;
  budget_allocated: number | null;
  target_date: string | null;
  department: string | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
  // Computed fields
  conversation_count?: number;
  quote_count?: number;
  total_cost?: number;
}

interface ProjectCardProps {
  project: Project;
  onView: (project: Project) => void;
  onDelete: (projectId: string) => void;
}

export const ProjectCard = ({ project, onView, onDelete }: ProjectCardProps) => {
  const conversationCount = project.conversation_count || 0;
  const quoteCount = project.quote_count || 0;
  const totalCost = project.total_cost || 0;
  const budgetAllocated = project.budget_allocated || 0;
  
  // Calculate progress percentage based on status
  const statusProgress: Record<ProjectStatus, number> = {
    planning: 10,
    in_progress: 30,
    pending_approval: 50,
    approved: 70,
    procuring: 85,
    completed: 100,
    on_hold: 0,
    cancelled: 0,
  };
  
  const progress = statusProgress[project.status];
  const budgetUsagePercent = budgetAllocated > 0 ? Math.min(100, (totalCost / budgetAllocated) * 100) : 0;
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const updatedAgo = formatDistanceToNow(new Date(project.updated_at), { addSuffix: true });

  return (
    <Card className="border-none shadow-soft hover:shadow-medium transition-all group">
      <CardContent className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <ProjectStatusBadge status={project.status} size="sm" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              Updated {updatedAgo}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onView(project)}>
                  <Eye className="mr-2 h-4 w-4" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onDelete(project.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Project Name & Description */}
        <div>
          <h3 className="font-semibold text-lg leading-tight">{project.name}</h3>
          {project.description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {project.description}
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-4 w-4" />
            <span>{conversationCount} conversation{conversationCount !== 1 ? "s" : ""}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <FileText className="h-4 w-4" />
            <span>{quoteCount} quote{quoteCount !== 1 ? "s" : ""}</span>
          </div>
        </div>

        {/* Budget */}
        {(totalCost > 0 || budgetAllocated > 0) && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Total Cost</span>
              <span className="font-semibold">{formatCurrency(totalCost)}</span>
            </div>
            {budgetAllocated > 0 && (
              <>
                <Progress 
                  value={budgetUsagePercent} 
                  className="h-2"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Budget: {formatCurrency(budgetAllocated)}</span>
                  <span>{Math.round(budgetUsagePercent)}% used</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* Progress */}
        {project.status !== "on_hold" && project.status !== "cancelled" && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Tags */}
        {project.tags && project.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
            {project.tags.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{project.tags.length - 3}
              </Badge>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1"
            onClick={() => onView(project)}
          >
            View Project
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
