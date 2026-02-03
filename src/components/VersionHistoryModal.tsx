import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Clock, Check, RotateCcw, FileText } from "lucide-react";

interface BusinessCaseVersion {
  id: string;
  version_number: number;
  version_label: string | null;
  project_name: string;
  total_investment: number;
  annual_savings: number;
  roi_percentage: number | null;
  is_current: boolean;
  is_draft: boolean;
  created_at: string;
}

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  versions: BusinessCaseVersion[];
  currentVersionId: string | null;
  onLoadVersion: (versionId: string) => void;
  isLoading?: boolean;
}

export const VersionHistoryModal = ({
  isOpen,
  onClose,
  versions,
  currentVersionId,
  onLoadVersion,
  isLoading = false,
}: VersionHistoryModalProps) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const getRelativeTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;

    return formatDate(dateString);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <DialogTitle className="text-xl">Version History</DialogTitle>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="px-6 py-3 bg-muted/50 border-b">
          <p className="text-sm text-muted-foreground">
            Last 5 versions of this business case. Click to load a previous version.
          </p>
        </div>

        <ScrollArea className="max-h-[60vh]">
          <div className="p-6 space-y-4">
            {versions.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No versions saved yet.</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Save a draft to create your first version.
                </p>
              </div>
            ) : (
              versions.map((version) => {
                const isCurrent = version.id === currentVersionId || version.is_current;
                
                return (
                  <div
                    key={version.id}
                    className={`border-2 rounded-xl p-5 transition-all ${
                      isCurrent
                        ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20"
                        : "border-border hover:border-primary/50 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg">
                            Version {version.version_number}
                          </span>
                          {isCurrent && (
                            <Badge className="bg-emerald-500 text-white text-xs">
                              <Check className="w-3 h-3 mr-1" />
                              Current
                            </Badge>
                          )}
                          {version.is_draft && !isCurrent && (
                            <Badge variant="secondary" className="text-xs">
                              Draft
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {version.version_label || `Draft ${version.version_number}`}
                        </p>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {getRelativeTime(version.created_at)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-4 p-4 bg-background rounded-lg border mb-4">
                      <div>
                        <p className="text-xs text-muted-foreground font-medium">
                          Investment
                        </p>
                        <p className="font-semibold">
                          {formatCurrency(version.total_investment)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium">
                          Annual Savings
                        </p>
                        <p className="font-semibold">
                          {formatCurrency(version.annual_savings)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium">ROI</p>
                        <p className="font-semibold text-emerald-600">
                          {version.roi_percentage?.toFixed(1) || "0"}%
                        </p>
                      </div>
                    </div>

                    {!isCurrent && (
                      <Button
                        onClick={() => onLoadVersion(version.id)}
                        disabled={isLoading}
                        className="w-full"
                        variant="outline"
                      >
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Load This Version
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
