import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Calculator, FolderKanban, MessageSquare, Library } from "lucide-react";
import { DashboardBoBoInput } from "@/components/DashboardBoBoInput";

const Dashboard = () => {
  const [profile, setProfile] = useState<any>(null);
  const [quoteCount, setQuoteCount] = useState(0);
  const [businessCaseCount, setBusinessCaseCount] = useState(0);
  const [projectCount, setProjectCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    // Fetch user profile, quote count, business case count, and project count in parallel
    const [profileResult, quotesResult, businessCasesResult, projectsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single(),
      supabase
        .from("quotes")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("business_cases")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
    ]);

    setProfile(profileResult.data);
    setQuoteCount(quotesResult.count || 0);
    setBusinessCaseCount(businessCasesResult.count || 0);
    setProjectCount(projectsResult.count || 0);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Hero Section with Always-On BoBo AI */}
          <div className="animate-fade-in">
            {/* Welcome Text */}
            <div className="mb-6">
              <h1 className="text-3xl font-bold mb-2 text-foreground">
                Welcome back{profile?.full_name ? `, ${profile.full_name}` : ""}!
              </h1>
              <p className="text-muted-foreground">
                What can we help you find today?
              </p>
            </div>

            {/* Always-On BoBo AI Chat Interface - Conversations stay here */}
            <DashboardBoBoInput />
          </div>

          {/* Dashboard Widgets - 2x2 Grid (4 widgets ONLY) */}
          <div className="grid grid-cols-2 gap-4">
            {/* Row 1 */}
            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => navigate("/chat-history")}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Chat History</h3>
                  <p className="text-sm text-muted-foreground">
                    View past conversations
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => navigate("/quotes")}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                  <FileText className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Quotes</h3>
                  <p className="text-sm text-muted-foreground">
                    {quoteCount} saved quote{quoteCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Row 2 */}
            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => navigate("/business-cases")}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                  <Calculator className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Business Cases</h3>
                  <p className="text-sm text-muted-foreground">
                    {businessCaseCount} saved case{businessCaseCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => navigate("/projects")}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                  <FolderKanban className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Projects</h3>
                  <p className="text-sm text-muted-foreground">
                    {projectCount} project{projectCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Vendor Resources - Separate Full-Width Section */}
          <Card
            className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-950/30 dark:to-cyan-950/30"
            onClick={() => navigate("/resources")}
          >
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-14 h-14 bg-white dark:bg-card rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0 border border-sky-200 dark:border-sky-800">
                <Library className="w-7 h-7 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-sky-900 dark:text-sky-100">Vendor Resources</h3>
                <p className="text-sm text-sky-700 dark:text-sky-300">
                  Datasheets, whitepapers & technical guides
                </p>
              </div>
              <span className="text-sm font-medium text-sky-600 dark:text-sky-400 group-hover:translate-x-1 transition-transform">
                Browse Resources →
              </span>
            </CardContent>
          </Card>

          {/* Value Score Section */}
          <Card className="border-none shadow-soft bg-gradient-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold mb-2 text-foreground">
                    Your NXT Value Score™
                  </h2>
                  <p className="text-muted-foreground">
                    Coming soon - track your technology spending optimization
                  </p>
                </div>
                <div className="text-4xl font-bold text-muted">--</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
