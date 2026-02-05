import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { BoBoProvider } from "@/contexts/BoBoContext";
import { AppLayout } from "@/components/AppLayout";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Marketplace from "./pages/Marketplace";
import Quotes from "./pages/Quotes";
import BusinessCases from "./pages/BusinessCases";
import Projects from "./pages/Projects";
import ChatHistory from "./pages/ChatHistory";
import AdminAnalytics from "./pages/AdminAnalytics";
import VendorResources from "./pages/VendorResources";
import EngineeringDashboard from "./pages/EngineeringDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <BoBoProvider>
          <AppLayout>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/quotes" element={<Quotes />} />
              <Route path="/business-cases" element={<BusinessCases />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/chat-history" element={<ChatHistory />} />
              <Route path="/admin-analytics" element={<AdminAnalytics />} />
              <Route path="/resources" element={<VendorResources />} />
              <Route path="/engineering" element={<EngineeringDashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppLayout>
        </BoBoProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
