import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, FileText, User, Calculator, FolderKanban } from "lucide-react";
import { BoBoChat } from "@/components/BoBoChat";

const Dashboard = () => {
  const [showChat, setShowChat] = useState(false);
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
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Welcome Section */}
          <div className="animate-fade-in">
            <h1 className="text-3xl font-bold mb-2">
              Welcome back{profile?.full_name ? `, ${profile.full_name}` : ""}!
            </h1>
            <p className="text-muted-foreground">
              What can we help you find today?
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => setShowChat(true)}
            >
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold">Chat with BoBo AI</h3>
                  <p className="text-sm text-muted-foreground">
                    Get instant recommendations
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group" onClick={() => navigate("/quotes")}>
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">View My Quotes</h3>
                  <p className="text-sm text-muted-foreground">
                    {quoteCount} saved quote{quoteCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => navigate("/projects")}
            >
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 bg-violet-500/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <FolderKanban className="w-6 h-6 text-violet-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Projects</h3>
                  <p className="text-sm text-muted-foreground">
                    {projectCount} project{projectCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              onClick={() => navigate("/business-cases")}
            >
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Calculator className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Business Cases</h3>
                  <p className="text-sm text-muted-foreground">
                    {businessCaseCount} saved case{businessCaseCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group">
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 bg-nxt-cyan/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <User className="w-6 h-6 text-nxt-cyan" />
                </div>
                <div>
                  <h3 className="font-semibold">My Profile</h3>
                  <p className="text-sm text-muted-foreground">
                    {profile?.company_name || "Update settings"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Activity Section */}
          <Card className="border-none shadow-soft">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
              <div className="text-center py-12 text-muted-foreground">
                <p>No recent activity yet.</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setShowChat(true)}
                >
                  Start with BoBo AI
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Value Score Placeholder */}
          <Card className="border-none shadow-soft bg-gradient-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold mb-2">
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

      {/* BoBo Chat Overlay */}
      {showChat && (
        <BoBoChat onClose={() => setShowChat(false)} />
      )}
    </div>
  );
};

export default Dashboard;