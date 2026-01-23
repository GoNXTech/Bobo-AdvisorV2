import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProjectCard, Project } from "@/components/ProjectCard";
import { CreateProjectModal } from "@/components/CreateProjectModal";
import { ProjectDetailModal } from "@/components/ProjectDetailModal";
import { ProjectStatus } from "@/components/ProjectStatusBadge";
import { BoBoChat } from "@/components/BoBoChat";
import { BoBoSearchBar } from "@/components/BoBoSearchBar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Plus,
  FolderKanban,
  Loader2,
} from "lucide-react";

type StatusFilter = "all" | "active" | "pending_approval" | "completed";
type SortOption = "updated" | "created" | "cost" | "target_date";

const DEPARTMENTS = [
  "All Departments",
  "IT",
  "Sales",
  "Marketing",
  "Engineering",
  "Finance",
  "Operations",
  "HR",
  "Executive",
];

const Projects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [sortBy, setSortBy] = useState<SortOption>("updated");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showBoBoChat, setShowBoBoChat] = useState(false);
  const [openConversationId, setOpenConversationId] = useState<string | null>(null);

  useEffect(() => {
    checkUserAndFetchProjects();
  }, []);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const setupRealtime = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      channel = supabase
        .channel("projects-metrics")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "conversations",
            filter: `user_id=eq.${session.user.id}`,
          },
          () => {
            fetchProjects();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "quotes",
            filter: `user_id=eq.${session.user.id}`,
          },
          () => {
            fetchProjects();
          }
        )
        .subscribe();
    };

    setupRealtime();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const checkUserAndFetchProjects = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    await fetchProjects();
  };

  const fetchProjects = async () => {
    setIsLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      // Fetch projects
      const { data: projectsData, error: projectsError } = await supabase
        .from("projects")
        .select("*")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false });

      if (projectsError) throw projectsError;

      // Fetch conversation and quote counts for each project
      const projectsWithCounts = await Promise.all(
        (projectsData || []).map(async (project) => {
          const [convResult, quoteResult] = await Promise.all([
            supabase
              .from("conversations")
              .select("id", { count: "exact", head: true })
              .eq("project_id", project.id),
            supabase
              .from("quotes")
              .select("id, total_amount", { count: "exact" })
              .eq("project_id", project.id),
          ]);

          const totalCost = (quoteResult.data || []).reduce(
            (sum, q) => sum + (q.total_amount || 0),
            0
          );

          return {
            ...project,
            status: project.status as ProjectStatus,
            conversation_count: convResult.count || 0,
            quote_count: quoteResult.count || 0,
            total_cost: totalCost,
          };
        })
      );

      setProjects(projectsWithCounts);
    } catch (error: any) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm("Are you sure you want to delete this project? This will unlink all conversations, quotes, and business cases.")) {
      return;
    }

    try {
      // Unlink items first (so counts won't get stuck and we don't leave orphaned references)
      const [unlinkConversations, unlinkQuotes, unlinkBusinessCases] = await Promise.all([
        supabase.from("conversations").update({ project_id: null }).eq("project_id", projectId),
        supabase.from("quotes").update({ project_id: null }).eq("project_id", projectId),
        supabase.from("business_cases").update({ project_id: null }).eq("project_id", projectId),
      ]);

      if (unlinkConversations.error) throw unlinkConversations.error;
      if (unlinkQuotes.error) throw unlinkQuotes.error;
      if (unlinkBusinessCases.error) throw unlinkBusinessCases.error;

      const { error } = await supabase.from("projects").delete().eq("id", projectId);
      if (error) throw error;

      toast.success("Project deleted");
      setProjects(projects.filter((p) => p.id !== projectId));
    } catch (error: any) {
      console.error("Error deleting project:", error);
      toast.error("Failed to delete project");
    }
  };

  // Enhanced filtering and sorting
  const filteredAndSortedProjects = useMemo(() => {
    let result = [...projects];

    // Enhanced search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();

      // Check for status-based searches
      const statusMappings: Record<string, ProjectStatus[]> = {
        'active': ['planning', 'in_progress', 'approved', 'procuring'],
        'pending': ['pending_approval'],
        'approval': ['pending_approval'],
        'completed': ['completed'],
        'done': ['completed'],
        'finished': ['completed'],
        'planning': ['planning'],
        'in progress': ['in_progress'],
        'procuring': ['procuring'],
        'on hold': ['on_hold'],
        'cancelled': ['cancelled'],
      };

      let isStatusSearch = false;

      // Status filter from search
      for (const [keyword, statuses] of Object.entries(statusMappings)) {
        if (query.includes(keyword)) {
          result = result.filter((p) => statuses.includes(p.status));
          isStatusSearch = true;
          break;
        }
      }

      // If not a status search, do text search
      if (!isStatusSearch) {
        result = result.filter(
          (p) =>
            p.name.toLowerCase().includes(query) ||
            p.description?.toLowerCase().includes(query) ||
            p.department?.toLowerCase().includes(query) ||
            p.tags?.some((t) => t.toLowerCase().includes(query))
        );
      }
    }

    // Status filter from buttons (only apply if not overridden by search)
    if (statusFilter !== "all" && !searchQuery) {
      if (statusFilter === "active") {
        result = result.filter((p) =>
          ["planning", "in_progress", "approved", "procuring"].includes(p.status)
        );
      } else if (statusFilter === "pending_approval") {
        result = result.filter((p) => p.status === "pending_approval");
      } else if (statusFilter === "completed") {
        result = result.filter((p) => p.status === "completed");
      }
    }

    // Department filter
    if (departmentFilter !== "All Departments") {
      result = result.filter((p) => p.department === departmentFilter);
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case "updated":
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        case "created":
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case "cost":
          return (b.total_cost || 0) - (a.total_cost || 0);
        case "target_date":
          if (!a.target_date) return 1;
          if (!b.target_date) return -1;
          return new Date(a.target_date).getTime() - new Date(b.target_date).getTime();
        default:
          return 0;
      }
    });

    return result;
  }, [projects, searchQuery, statusFilter, departmentFilter, sortBy]);

  // Status counts for filter badges
  const statusCounts = useMemo(() => {
    const active = projects.filter((p) =>
      ["planning", "in_progress", "approved", "procuring"].includes(p.status)
    ).length;
    const pendingApproval = projects.filter((p) => p.status === "pending_approval").length;
    const completed = projects.filter((p) => p.status === "completed").length;
    return { all: projects.length, active, pending_approval: pendingApproval, completed };
  }, [projects]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <FolderKanban className="h-8 w-8 text-primary" />
                Projects
              </h1>
              <p className="text-muted-foreground mt-1">
                Organize your conversations and quotes into cohesive projects
              </p>
            </div>
            <Button onClick={() => setShowCreateModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          </div>

          {/* BoBo Search Bar */}
          <BoBoSearchBar
            placeholder="Ask BoBo to find projects... (e.g., 'show active projects', 'find IT projects')"
            onSearch={setSearchQuery}
          />

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            {/* Status Filter */}
            <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 flex-1">
              {[
                { value: "all", label: "All", count: statusCounts.all },
                { value: "active", label: "Active", count: statusCounts.active },
                { value: "pending_approval", label: "Pending Approval", count: statusCounts.pending_approval },
                { value: "completed", label: "Completed", count: statusCounts.completed },
              ].map((filter) => (
                <Button
                  key={filter.value}
                  variant={statusFilter === filter.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter(filter.value as StatusFilter)}
                  className="whitespace-nowrap"
                >
                  {filter.label}
                  <Badge
                    variant="secondary"
                    className="ml-2 bg-background/50"
                  >
                    {filter.count}
                  </Badge>
                </Button>
              ))}
            </div>
          </div>

          {/* Additional Filters */}
          <div className="flex gap-4">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">Recently Updated</SelectItem>
                <SelectItem value="created">Recently Created</SelectItem>
                <SelectItem value="cost">Total Cost</SelectItem>
                <SelectItem value="target_date">Target Date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Projects Grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredAndSortedProjects.length === 0 ? (
            <Card className="border-none shadow-soft">
              <CardContent className="p-12 text-center">
                <FolderKanban className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">
                  {projects.length === 0 ? "No projects yet" : "No projects match your filters"}
                </h3>
                <p className="text-muted-foreground mb-6">
                  {projects.length === 0
                    ? "Create your first project to organize related conversations and quotes."
                    : "Try adjusting your search or filters."}
                </p>
                {projects.length === 0 && (
                  <Button onClick={() => setShowCreateModal(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Create Your First Project
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAndSortedProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onView={setSelectedProject}
                  onDelete={handleDeleteProject}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <CreateProjectModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onProjectCreated={fetchProjects}
      />

      <ProjectDetailModal
        project={selectedProject}
        open={!!selectedProject}
        onOpenChange={(open) => !open && setSelectedProject(null)}
        onProjectUpdated={fetchProjects}
        onOpenConversation={(conversationId) => {
          setOpenConversationId(conversationId);
          setShowBoBoChat(true);
        }}
      />

      {/* BoBo Chat for opening conversations */}
      {showBoBoChat && (
        <BoBoChat onClose={() => setShowBoBoChat(false)} />
      )}
    </div>
  );
};

export default Projects;
