import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Search, FolderPlus, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Project {
  id: string;
  name: string;
  status: string;
  budget_allocated: number | null;
}

interface AddQuoteToProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quoteId: string;
  quoteName: string;
  quoteAmount: number;
  currentProjectId?: string | null;
  onSuccess?: () => void;
}

export const AddQuoteToProjectModal = ({
  open,
  onOpenChange,
  quoteId,
  quoteName,
  quoteAmount,
  currentProjectId,
  onSuccess,
}: AddQuoteToProjectModalProps) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(currentProjectId || null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectBudget, setNewProjectBudget] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadProjects();
      setSelectedProjectId(currentProjectId || null);
      setSearchQuery("");
      setShowCreateForm(false);
    }
  }, [open, currentProjectId]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      setFilteredProjects(
        projects.filter((p) => p.name.toLowerCase().includes(query))
      );
    } else {
      setFilteredProjects(projects);
    }
  }, [searchQuery, projects]);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data, error } = await supabase
        .from("projects")
        .select("id, name, status, budget_allocated")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setProjects(data || []);
      setFilteredProjects(data || []);
    } catch (error) {
      console.error("Error loading projects:", error);
      toast({
        title: "Error",
        description: "Failed to load projects.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddToProject = async () => {
    if (!selectedProjectId) return;

    setSaving(true);
    try {
      const selectedProject = projects.find((p) => p.id === selectedProjectId);

      // Update the quote with the project_id
      const { error } = await supabase
        .from("quotes")
        .update({
          project_id: selectedProjectId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", quoteId);

      if (error) throw error;

      // Update project timestamp
      await supabase
        .from("projects")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", selectedProjectId);

      toast({
        title: "✓ Quote added to project",
        description: `Added to "${selectedProject?.name}"`,
      });

      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error adding quote to project:", error);
      toast({
        title: "Error",
        description: "Failed to add quote to project.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAndAdd = async () => {
    if (!newProjectName.trim()) return;

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      // Create new project
      const { data: newProject, error: createError } = await supabase
        .from("projects")
        .insert({
          user_id: session.user.id,
          name: newProjectName.trim(),
          budget_allocated: newProjectBudget ? parseFloat(newProjectBudget) : null,
          status: "planning",
          status_history: [],
        })
        .select()
        .single();

      if (createError) throw createError;

      // Link quote to new project
      const { error: linkError } = await supabase
        .from("quotes")
        .update({
          project_id: newProject.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", quoteId);

      if (linkError) throw linkError;

      toast({
        title: "✓ Project created & quote added",
        description: `Created "${newProject.name}" and added the quote.`,
      });

      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating project:", error);
      toast({
        title: "Error",
        description: "Failed to create project.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {currentProjectId ? "Change Project" : "Add Quote to Project"}
          </DialogTitle>
          <DialogDescription className="space-y-1">
            <div className="font-medium text-foreground">{quoteName}</div>
            <div>Amount: {formatCurrency(quoteAmount)}</div>
          </DialogDescription>
        </DialogHeader>

        {showCreateForm ? (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="projectName">Project Name *</Label>
              <Input
                id="projectName"
                placeholder="e.g., Laptop Refresh 2.0"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget">Budget (optional)</Label>
              <Input
                id="budget"
                type="number"
                placeholder="e.g., 50000"
                value={newProjectBudget}
                onChange={(e) => setNewProjectBudget(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCreateForm(false)}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                onClick={handleCreateAndAdd}
                disabled={!newProjectName.trim() || saving}
                className="flex-1"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <FolderPlus className="w-4 h-4 mr-2" />
                )}
                Create & Add
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4 py-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <ScrollArea className="h-[200px] border rounded-md">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredProjects.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-4">
                    <p>No projects found</p>
                    <Button
                      variant="link"
                      onClick={() => setShowCreateForm(true)}
                    >
                      Create a new project
                    </Button>
                  </div>
                ) : (
                  <div className="p-2 space-y-1">
                    {filteredProjects.map((project) => (
                      <div
                        key={project.id}
                        onClick={() => setSelectedProjectId(project.id)}
                        className={cn(
                          "p-3 rounded-md cursor-pointer transition-colors",
                          "hover:bg-muted/50",
                          selectedProjectId === project.id
                            ? "bg-primary/10 border border-primary/30"
                            : "border border-transparent"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">
                              {project.name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Status: {project.status}
                              {project.budget_allocated && (
                                <> • Budget: {formatCurrency(project.budget_allocated)}</>
                              )}
                            </div>
                          </div>
                          {selectedProjectId === project.id && (
                            <Check className="w-5 h-5 text-primary flex-shrink-0 ml-2" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowCreateForm(true)}
              >
                <FolderPlus className="w-4 h-4 mr-2" />
                Create New Project
              </Button>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddToProject}
                disabled={!selectedProjectId || saving}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {currentProjectId ? "Change Project" : "Add to Project"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
