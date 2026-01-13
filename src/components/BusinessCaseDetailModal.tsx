import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  TrendingUp,
  DollarSign,
  Clock,
  Download,
  Mail,
  Edit,
  X,
  FileText,
  AlertTriangle,
  Zap,
  Target,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BusinessCase {
  id: string;
  project_name: string;
  status: string;
  total_investment: number;
  annual_savings: number;
  roi_percentage: number;
  payback_period: number | null;
  executive_summary: string | null;
  current_situation: string | null;
  proposed_solution: string | null;
  productivity_improvements: string | null;
  risk_mitigation: string | null;
  competitive_advantage: string | null;
  related_quote_id: string | null;
  created_at: string;
  updated_at: string;
}

interface BusinessCaseDetailModalProps {
  businessCase: BusinessCase | null;
  open: boolean;
  onClose: () => void;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className: "bg-muted text-muted-foreground",
  },
  submitted: {
    label: "Submitted",
    className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-500/10 text-red-600 border-red-500/20",
  },
};

export const BusinessCaseDetailModal = ({
  businessCase,
  open,
  onClose,
}: BusinessCaseDetailModalProps) => {
  const { toast } = useToast();

  if (!businessCase) return null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleDownloadPDF = () => {
    toast({
      title: "Coming Soon",
      description: "PDF download will be available shortly.",
    });
  };

  const handleEmail = () => {
    toast({
      title: "Coming Soon",
      description: "Email functionality will be available shortly.",
    });
  };

  const handleEdit = () => {
    toast({
      title: "Coming Soon",
      description: "Editing will be available shortly.",
    });
  };

  const status = statusConfig[businessCase.status] || statusConfig.draft;

  const sections = [
    {
      title: "Executive Summary",
      icon: FileText,
      content: businessCase.executive_summary,
    },
    {
      title: "Current Situation",
      icon: Target,
      content: businessCase.current_situation,
    },
    {
      title: "Proposed Solution",
      icon: Zap,
      content: businessCase.proposed_solution,
    },
    {
      title: "Productivity Improvements",
      icon: TrendingUp,
      content: businessCase.productivity_improvements,
    },
    {
      title: "Risk Mitigation",
      icon: AlertTriangle,
      content: businessCase.risk_mitigation,
    },
    {
      title: "Competitive Advantage",
      icon: Target,
      content: businessCase.competitive_advantage,
    },
  ].filter((s) => s.content);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <DialogTitle className="text-2xl">{businessCase.project_name}</DialogTitle>
              <div className="flex items-center gap-2">
                <Badge className={status.className}>{status.label}</Badge>
                <span className="text-sm text-muted-foreground">
                  Created {formatDate(businessCase.created_at)}
                </span>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-200px)]">
          <div className="p-6 space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-emerald-500/5 border-emerald-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-emerald-600 mb-1">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-xs">ROI</span>
                  </div>
                  <p className="font-bold text-2xl text-emerald-600">
                    {businessCase.roi_percentage.toFixed(0)}%
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-xs">Investment</span>
                  </div>
                  <p className="font-bold text-xl">
                    {formatPrice(businessCase.total_investment)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-xs">Annual Savings</span>
                  </div>
                  <p className="font-bold text-xl text-emerald-600">
                    {formatPrice(businessCase.annual_savings)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs">Payback Period</span>
                  </div>
                  <p className="font-bold text-xl">
                    {businessCase.payback_period
                      ? `${businessCase.payback_period.toFixed(1)} mo`
                      : "N/A"}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Sections */}
            {sections.length > 0 ? (
              <div className="space-y-4">
                {sections.map((section, index) => {
                  const Icon = section.icon;
                  return (
                    <Card key={index}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Icon className="w-4 h-4 text-muted-foreground" />
                          {section.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {section.content}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="border-dashed">
                <CardContent className="text-center py-8">
                  <FileText className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">
                    No detailed sections available for this business case.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>

        {/* Action Buttons */}
        <div className="border-t p-4 flex flex-wrap gap-2 justify-end bg-muted/30">
          <Button variant="outline" size="sm" onClick={handleEdit}>
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleEmail}>
            <Mail className="w-4 h-4 mr-2" />
            Share via Email
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
