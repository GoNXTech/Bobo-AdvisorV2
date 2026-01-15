import { LucideIcon, Lightbulb, Loader, Hourglass, CheckCircle2, ShoppingCart, Flag, Pause, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ProjectStatus = 
  | "planning" 
  | "in_progress" 
  | "pending_approval" 
  | "approved" 
  | "procuring" 
  | "completed" 
  | "on_hold" 
  | "cancelled";

interface StatusConfig {
  label: string;
  icon: LucideIcon;
  className: string;
}

export const projectStatusConfig: Record<ProjectStatus, StatusConfig> = {
  planning: {
    label: "Planning",
    icon: Lightbulb,
    className: "bg-blue-500/10 text-blue-600 border-blue-200",
  },
  in_progress: {
    label: "In Progress",
    icon: Loader,
    className: "bg-purple-500/10 text-purple-600 border-purple-200",
  },
  pending_approval: {
    label: "Pending Approval",
    icon: Hourglass,
    className: "bg-amber-500/10 text-amber-600 border-amber-200",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    className: "bg-green-500/10 text-green-600 border-green-200",
  },
  procuring: {
    label: "Procuring",
    icon: ShoppingCart,
    className: "bg-teal-500/10 text-teal-600 border-teal-200",
  },
  completed: {
    label: "Completed",
    icon: Flag,
    className: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  },
  on_hold: {
    label: "On Hold",
    icon: Pause,
    className: "bg-gray-500/10 text-gray-600 border-gray-200",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    className: "bg-red-500/10 text-red-600 border-red-200",
  },
};

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

export const ProjectStatusBadge = ({ 
  status, 
  size = "md",
  showIcon = true 
}: ProjectStatusBadgeProps) => {
  const config = projectStatusConfig[status];
  const Icon = config.icon;
  
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-2.5 py-1",
    lg: "text-base px-3 py-1.5",
  };

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-4 h-4",
    lg: "w-5 h-5",
  };

  return (
    <Badge 
      variant="outline" 
      className={cn(
        "font-medium gap-1.5 border",
        config.className,
        sizeClasses[size]
      )}
    >
      {showIcon && <Icon className={iconSizes[size]} />}
      {config.label}
    </Badge>
  );
};
