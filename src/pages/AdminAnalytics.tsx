import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  MessageSquare,
  Users,
  TrendingUp,
  Target,
  AlertCircle,
  DollarSign,
  ShoppingCart,
  Brain,
} from "lucide-react";

interface MarketingSignal {
  id: string;
  signal_type: string;
  signal_description: string | null;
  urgency_level: string | null;
  signal_strength: number | null;
  created_at: string | null;
  user_id: string;
}

interface Analytics {
  totalConversations: number;
  totalMessages: number;
  avgMessagesPerConversation: number;
  conversionRate: number;
  topProducts: { name: string; count: number }[];
  topVendors: { name: string; count: number }[];
  customerSegments: { name: string; value: number }[];
  marketingSignals: MarketingSignal[];
  intentBreakdown: { name: string; value: number }[];
  sentimentBreakdown: { name: string; value: number }[];
  conversationsByDay: { date: string; count: number }[];
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];
const URGENCY_COLORS = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
};

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<Analytics>({
    totalConversations: 0,
    totalMessages: 0,
    avgMessagesPerConversation: 0,
    conversionRate: 0,
    topProducts: [],
    topVendors: [],
    customerSegments: [],
    marketingSignals: [],
    intentBreakdown: [],
    sentimentBreakdown: [],
    conversationsByDay: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    checkAdminAccess();
  }, []);

  async function checkAdminAccess() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    // Check if user has admin role
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (!roles) {
      navigate("/dashboard");
      return;
    }

    setIsAdmin(true);
    loadAnalytics();
  }

  async function loadAnalytics() {
    setIsLoading(true);

    try {
      // Total conversations
      const { count: totalConvos } = await supabase
        .from("bobo_conversations")
        .select("*", { count: "exact", head: true });

      // Total messages
      const { count: totalMsgs } = await supabase
        .from("bobo_messages")
        .select("*", { count: "exact", head: true });

      // Conversation outcomes for conversion rate
      const { data: outcomes } = await supabase
        .from("bobo_conversations")
        .select("outcome");

      const conversions =
        outcomes?.filter(
          (o) => o.outcome === "quote_generated" || o.outcome === "converted_to_purchase"
        ).length || 0;
      const conversionRate = ((conversions / (outcomes?.length || 1)) * 100).toFixed(1);

      // Top products
      const { data: productInteractions } = await supabase
        .from("bobo_product_interactions")
        .select("product_name, product_vendor");

      const productCounts: Record<string, number> = {};
      const vendorCounts: Record<string, number> = {};
      productInteractions?.forEach((pi) => {
        productCounts[pi.product_name] = (productCounts[pi.product_name] || 0) + 1;
        if (pi.product_vendor) {
          vendorCounts[pi.product_vendor] = (vendorCounts[pi.product_vendor] || 0) + 1;
        }
      });

      const topProducts = Object.entries(productCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));

      const topVendors = Object.entries(vendorCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));

      // Customer segments by price sensitivity
      const { data: profiles } = await supabase
        .from("customer_intelligence_profiles")
        .select("price_sensitivity_score");

      const segments = [
        { name: "Budget Conscious", value: 0 },
        { name: "Value Seekers", value: 0 },
        { name: "Premium Buyers", value: 0 },
      ];

      profiles?.forEach((p) => {
        const score = p.price_sensitivity_score || 0;
        if (score > 0.7) segments[0].value++;
        else if (score > 0.3) segments[1].value++;
        else segments[2].value++;
      });

      // Intent breakdown
      const { data: messages } = await supabase
        .from("bobo_messages")
        .select("detected_intent, sentiment")
        .eq("role", "user")
        .not("detected_intent", "is", null);

      const intentCounts: Record<string, number> = {};
      const sentimentCounts: Record<string, number> = {};
      messages?.forEach((m) => {
        if (m.detected_intent) {
          intentCounts[m.detected_intent] = (intentCounts[m.detected_intent] || 0) + 1;
        }
        if (m.sentiment) {
          sentimentCounts[m.sentiment] = (sentimentCounts[m.sentiment] || 0) + 1;
        }
      });

      const intentBreakdown = Object.entries(intentCounts)
        .map(([name, value]) => ({ name: name.replace(/_/g, " "), value }))
        .sort((a, b) => b.value - a.value);

      const sentimentBreakdown = Object.entries(sentimentCounts).map(([name, value]) => ({
        name,
        value,
      }));

      // Marketing signals
      const { data: signals } = await supabase
        .from("marketing_opportunity_signals")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      // Conversations by day (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: recentConvos } = await supabase
        .from("bobo_conversations")
        .select("started_at")
        .gte("started_at", thirtyDaysAgo.toISOString());

      const dayMap: Record<string, number> = {};
      recentConvos?.forEach((c) => {
        const day = new Date(c.started_at).toISOString().split("T")[0];
        dayMap[day] = (dayMap[day] || 0) + 1;
      });

      const conversationsByDay = Object.entries(dayMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      setAnalytics({
        totalConversations: totalConvos || 0,
        totalMessages: totalMsgs || 0,
        avgMessagesPerConversation: (totalMsgs || 0) / (totalConvos || 1),
        conversionRate: parseFloat(conversionRate),
        topProducts,
        topVendors,
        customerSegments: segments,
        marketingSignals: signals || [],
        intentBreakdown,
        sentimentBreakdown,
        conversationsByDay,
      });
    } catch (error) {
      console.error("Error loading analytics:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleReviewSignal(signalId: string, status: string) {
    const { data: { user } } = await supabase.auth.getUser();
    
    await supabase
      .from("marketing_opportunity_signals")
      .update({
        signal_status: status,
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", signalId);

    loadAnalytics();
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            BoBo Analytics & Customer Intelligence
          </h1>
          <p className="text-muted-foreground mt-2">
            Track conversations, analyze customer behavior, and identify opportunities
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="conversations">Conversations</TabsTrigger>
              <TabsTrigger value="products">Products</TabsTrigger>
              <TabsTrigger value="signals">Marketing Signals</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  title="Total Conversations"
                  value={analytics.totalConversations.toLocaleString()}
                  icon={<MessageSquare className="h-6 w-6" />}
                  color="text-blue-500"
                />
                <MetricCard
                  title="Total Messages"
                  value={analytics.totalMessages.toLocaleString()}
                  icon={<Users className="h-6 w-6" />}
                  color="text-green-500"
                />
                <MetricCard
                  title="Avg Messages/Conversation"
                  value={analytics.avgMessagesPerConversation.toFixed(1)}
                  icon={<TrendingUp className="h-6 w-6" />}
                  color="text-purple-500"
                />
                <MetricCard
                  title="Conversion Rate"
                  value={`${analytics.conversionRate}%`}
                  icon={<Target className="h-6 w-6" />}
                  color="text-orange-500"
                />
              </div>

              {/* Conversations Over Time */}
              <Card>
                <CardHeader>
                  <CardTitle>Conversations Over Time (Last 30 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analytics.conversationsByDay}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickFormatter={(val) => val.slice(5)} />
                      <YAxis />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Intent & Sentiment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Customer Intent Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analytics.intentBreakdown.slice(0, 8)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={120} fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="value" fill="hsl(var(--primary))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Customer Sentiment</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={analytics.sentimentBreakdown}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) =>
                            `${name} (${(percent * 100).toFixed(0)}%)`
                          }
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {analytics.sentimentBreakdown.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Customer Segments */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer Segments by Price Sensitivity</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analytics.customerSegments}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) =>
                          `${name} (${(percent * 100).toFixed(0)}%)`
                        }
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {analytics.customerSegments.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="conversations" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Conversations</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Detailed conversation logs coming soon...
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="products" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Most Discussed Products</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart data={analytics.topProducts}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Vendors</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <PieChart>
                        <Pie
                          data={analytics.topVendors}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) =>
                            `${name} (${(percent * 100).toFixed(0)}%)`
                          }
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="count"
                        >
                          {analytics.topVendors.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="signals" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-orange-500" />
                    Marketing Opportunity Signals
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-semibold">Type</th>
                          <th className="text-left py-3 px-4 font-semibold">Strength</th>
                          <th className="text-left py-3 px-4 font-semibold">Urgency</th>
                          <th className="text-left py-3 px-4 font-semibold">Timeline</th>
                          <th className="text-left py-3 px-4 font-semibold">Status</th>
                          <th className="text-left py-3 px-4 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.marketingSignals.map((signal) => (
                          <tr key={signal.id} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-4">
                              <span className="font-medium">
                                {signal.signal_type.replace(/_/g, " ")}
                              </span>
                              {signal.signal_description && (
                                <p className="text-sm text-muted-foreground">
                                  {signal.signal_description}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary"
                                    style={{ width: `${(signal.signal_strength || 0) * 100}%` }}
                                  />
                                </div>
                                <span className="text-sm">
                                  {((signal.signal_strength || 0) * 100).toFixed(0)}%
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <Badge
                                className={
                                  URGENCY_COLORS[
                                    signal.urgency_level as keyof typeof URGENCY_COLORS
                                  ] || ""
                                }
                              >
                                {signal.urgency_level}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-sm">
                              {signal.estimated_timeline || "—"}
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant="outline">{signal.signal_status}</Badge>
                            </td>
                            <td className="py-3 px-4">
                              {signal.signal_status === "new" && (
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleReviewSignal(signal.id, "reviewed")}
                                  >
                                    Review
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      handleReviewSignal(signal.id, "not_relevant")
                                    }
                                  >
                                    Dismiss
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                        {analytics.marketingSignals.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-muted-foreground">
                              No marketing signals detected yet. Start conversations with BoBo
                              to generate insights.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div className={`${color}`}>{icon}</div>
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
