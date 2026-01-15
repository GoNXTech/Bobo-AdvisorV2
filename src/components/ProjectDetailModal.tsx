import { useState, useEffect } from "react";
import { format, formatDistanceToNow } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProjectStatusBadge, ProjectStatus, projectStatusConfig } from "@/components/ProjectStatusBadge";
import { StageBadge } from "@/components/QuoteLifecycle";
import { Project } from "@/components/ProjectCard";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  MessageSquare,
  FileText,
  Calendar,
  Building,
  DollarSign,
  Target,
  Clock,
  ArrowLeft,
  Edit2,
  ExternalLink,
} from "lucide-react";

interface Conversation {
  id: string;
  created_at: string;
  updated_at: string | null;
  messages: unknown;
}

interface Quote {
  id: string;
  quote_number: string;
  products: any;
  total_amount: number;
  stage: string;
  expires_at: string;
  created_at: string;
}

interface ProjectDetailModalProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectUpdated: () => void;
}

export const ProjectDetailModal = ({
  project,
  open,
  onOpenChange,
  onProjectUpdated,
}: ProjectDetailModalProps) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    if (project && open) {
      fetchProjectData();
    }
  }, [project, open]);

  const fetchProjectData = async () => {
    if (!project) return;
    setIsLoading(true);

    try {
      const [conversationsResult, quotesResult] = await Promise.all([
        supabase
          .from("conversations")
          .select("*")
          .eq("project_id", project.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("quotes")
          .select("*")
          .eq("project_id", project.id)
          .order("created_at", { ascending: false }),
      ]);

      if (conversationsResult.error) throw conversationsResult.error;
      if (quotesResult.error) throw quotesResult.error;

      setConversations((conversationsResult.data || []) as Conversation[]);
      setQuotes(quotesResult.data || []);
    } catch (error: any) {
      console.error("Error fetching project data:", error);
      toast.error("Failed to load project details");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: ProjectStatus) => {
    if (!project) return;
    setIsUpdatingStatus(true);

    try {
      const statusHistoryEntry = {
        status: newStatus,
        changedAt: new Date().toISOString(),
      };

      const currentHistory = Array.isArray(project.status_history) ? project.status_history : [];

      const { error } = await supabase
        .from("projects")
        .update({
          status: newStatus,
          status_history: [...currentHistory, statusHistoryEntry] as any,
        })
        .eq("id", project.id);

      if (error) throw error;

      toast.success(`Project status updated to ${projectStatusConfig[newStatus].label}`);
      onProjectUpdated();
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (!project) return null;

  const totalCost = quotes.reduce((sum, q) => sum + (q.total_amount || 0), 0);
  const budgetAllocated = project.budget_allocated || 0;
  const budgetRemaining = budgetAllocated - totalCost;
  const budgetUsagePercent = budgetAllocated > 0 ? Math.min(100, (totalCost / budgetAllocated) * 100) : 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="space-y-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Projects
            </Button>
            <div className="flex items-center gap-2">
              <Select
                value={project.status}
                onValueChange={(value) => handleStatusChange(value as ProjectStatus)}
                disabled={isUpdatingStatus}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(projectStatusConfig).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <config.icon className="h-4 w-4" />
                        {config.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <div className="flex items-start gap-3">
              <ProjectStatusBadge status={project.status} />
              <div className="flex-1">
                <DialogTitle className="text-2xl">{project.name}</DialogTitle>
                {project.description && (
                  <p className="text-muted-foreground mt-1">{project.description}</p>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
            {budgetAllocated > 0 && (
              <>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">Budget</p>
                  <p className="font-semibold">{formatCurrency(budgetAllocated)}</p>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">Spent</p>
                  <p className="font-semibold">{formatCurrency(totalCost)}</p>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">Remaining</p>
                  <p className={`font-semibold ${budgetRemaining < 0 ? "text-destructive" : ""}`}>
                    {formatCurrency(budgetRemaining)}
                  </p>
                </div>
              </>
            )}
            {project.target_date && (
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Target Date</p>
                <p className="font-semibold">{format(new Date(project.target_date), "MMM d, yyyy")}</p>
              </div>
            )}
          </div>

          {/* Tags */}
          {project.tags && project.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {project.department && (
                <Badge variant="outline" className="text-xs gap-1">
                  <Building className="h-3 w-3" />
                  {project.department}
                </Badge>
              )}
            </div>
          )}
        </DialogHeader>

        <Separator />

        <Tabs defaultValue="overview" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="items">
              Conversations & Quotes ({conversations.length + quotes.length})
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1">
            <TabsContent value="overview" className="p-4 space-y-6">
              {/* Budget Chart */}
              {budgetAllocated > 0 && (
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      Budget Tracking
                    </h4>
                    <Progress value={budgetUsagePercent} className="h-3" />
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>{Math.round(budgetUsagePercent)}% used</span>
                      <span>{formatCurrency(budgetRemaining)} remaining</span>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Quick Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <MessageSquare className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-2xl font-bold">{conversations.length}</p>
                    <p className="text-xs text-muted-foreground">Conversations</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-2xl font-bold">{quotes.length}</p>
                    <p className="text-xs text-muted-foreground">Quotes</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <Target className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-2xl font-bold">{formatCurrency(totalCost)}</p>
                    <p className="text-xs text-muted-foreground">Total Cost</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <Clock className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm font-medium">
                      {formatDistanceToNow(new Date(project.created_at), { addSuffix: true })}
                    </p>
                    <p className="text-xs text-muted-foreground">Created</p>
                  </CardContent>
                </Card>
              </div>

              {/* Empty State */}
              {conversations.length === 0 && quotes.length === 0 && (
                <Card>
                  <CardContent className="p-8 text-center">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <h4 className="font-medium mb-2">No items yet</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      Start adding conversations and quotes to this project.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="items" className="p-4">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Conversations */}
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Conversations ({conversations.length})
                  </h4>
                  {conversations.length === 0 ? (
                    <Card>
                      <CardContent className="p-4 text-center text-muted-foreground text-sm">
                        No conversations linked
                      </CardContent>
                    </Card>
                  ) : (
                    conversations.map((conv) => (
                      <Card key={conv.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">
                                Chat from {format(new Date(conv.created_at), "MMM d, yyyy")}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {Array.isArray(conv.messages) ? conv.messages.length : 0} messages
                              </p>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>

                {/* Quotes */}
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Quotes ({quotes.length})
                  </h4>
                  {quotes.length === 0 ? (
                    <Card>
                      <CardContent className="p-4 text-center text-muted-foreground text-sm">
                        No quotes linked
                      </CardContent>
                    </Card>
                  ) : (
                    quotes.map((quote) => {
                      const products = quote.products as any[];
                      const productName = products?.[0]?.name || "Quote";
                      return (
                        <Card key={quote.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{productName}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {quote.quote_number} • {formatCurrency(quote.total_amount)}
                                </p>
                              </div>
                              <StageBadge stage={quote.stage as any} size="sm" />
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
