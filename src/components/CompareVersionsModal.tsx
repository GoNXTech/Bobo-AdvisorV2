import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, ArrowLeftRight, ArrowUp, ArrowDown, Minus, Circle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface BusinessCaseVersion {
  id: string;
  version_number: number;
  version_label: string | null;
  project_name: string;
  problem_statement: string | null;
  proposed_solution: string | null;
  total_investment: number;
  annual_savings: number;
  roi_percentage: number | null;
  payback_period_months: number | null;
  implementation_time: string | null;
  target_audience: string | null;
  urgency: string | null;
  risks: string | null;
  expected_benefits: string | null;
  created_at: string;
}

interface CompareVersionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  versions: BusinessCaseVersion[];
  businessCaseId: string | null;
}

interface ComparisonField {
  label: string;
  key: keyof BusinessCaseVersion;
  type: "text" | "currency" | "percentage" | "number" | "multiline";
}

const comparisonFields: ComparisonField[] = [
  { label: "Case Name", key: "project_name", type: "text" },
  { label: "Problem Statement", key: "problem_statement", type: "multiline" },
  { label: "Proposed Solution", key: "proposed_solution", type: "multiline" },
  { label: "Total Investment", key: "total_investment", type: "currency" },
  { label: "Annual Savings", key: "annual_savings", type: "currency" },
  { label: "ROI Percentage", key: "roi_percentage", type: "percentage" },
  { label: "Payback Period (months)", key: "payback_period_months", type: "number" },
  { label: "Implementation Time", key: "implementation_time", type: "text" },
  { label: "Target Audience", key: "target_audience", type: "text" },
  { label: "Urgency", key: "urgency", type: "text" },
  { label: "Risks", key: "risks", type: "multiline" },
  { label: "Expected Benefits", key: "expected_benefits", type: "multiline" },
];

export const CompareVersionsModal = ({
  isOpen,
  onClose,
  versions,
  businessCaseId,
}: CompareVersionsModalProps) => {
  const [versionAId, setVersionAId] = useState<string>("");
  const [versionBId, setVersionBId] = useState<string>("");
  const [versionAData, setVersionAData] = useState<BusinessCaseVersion | null>(null);
  const [versionBData, setVersionBData] = useState<BusinessCaseVersion | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  useEffect(() => {
    if (versions.length >= 2) {
      setVersionAId(versions[1]?.id || "");
      setVersionBId(versions[0]?.id || "");
    }
  }, [versions]);

  const loadVersionData = async () => {
    if (!versionAId || !versionBId) return;

    setIsComparing(true);
    try {
      const [responseA, responseB] = await Promise.all([
        supabase
          .from("business_case_versions")
          .select("*")
          .eq("id", versionAId)
          .single(),
        supabase
          .from("business_case_versions")
          .select("*")
          .eq("id", versionBId)
          .single(),
      ]);

      if (responseA.data) setVersionAData(responseA.data as BusinessCaseVersion);
      if (responseB.data) setVersionBData(responseB.data as BusinessCaseVersion);
    } catch (error) {
      console.error("Error loading versions:", error);
    } finally {
      setIsComparing(false);
    }
  };

  const formatValue = (value: any, type: string): string => {
    if (value === null || value === undefined) return "—";

    switch (type) {
      case "currency":
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 0,
        }).format(value);
      case "percentage":
        return `${parseFloat(value).toFixed(1)}%`;
      case "number":
        return parseFloat(value).toFixed(1);
      default:
        return String(value);
    }
  };

  const getDifference = (
    valueA: any,
    valueB: any,
    type: string
  ): "same" | "increased" | "decreased" | "changed" => {
    if (valueA === valueB) return "same";
    if (valueA === null && valueB !== null) return "changed";
    if (valueA !== null && valueB === null) return "changed";

    if (type === "currency" || type === "percentage" || type === "number") {
      const numA = parseFloat(valueA) || 0;
      const numB = parseFloat(valueB) || 0;
      if (numB > numA) return "increased";
      if (numB < numA) return "decreased";
      return "same";
    }

    return "changed";
  };

  const getChangeIndicator = (difference: string) => {
    switch (difference) {
      case "increased":
        return <ArrowUp className="w-4 h-4 text-emerald-600" />;
      case "decreased":
        return <ArrowDown className="w-4 h-4 text-red-500" />;
      case "changed":
        return <Circle className="w-3 h-3 fill-amber-500 text-amber-500" />;
      default:
        return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <ArrowLeftRight className="w-5 h-5 text-primary" />
              </div>
              <DialogTitle className="text-xl">Compare Versions</DialogTitle>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="p-6 border-b bg-muted/30">
          <div className="flex items-end gap-4">
            <div className="flex-1 space-y-2">
              <label className="text-sm font-medium">Version A (Older)</label>
              <Select value={versionAId} onValueChange={setVersionAId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select version" />
                </SelectTrigger>
                <SelectContent>
                  {versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      Version {v.version_number} - {v.version_label || `Draft ${v.version_number}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="pb-2">
              <span className="text-lg font-semibold text-muted-foreground">vs</span>
            </div>

            <div className="flex-1 space-y-2">
              <label className="text-sm font-medium">Version B (Newer)</label>
              <Select value={versionBId} onValueChange={setVersionBId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select version" />
                </SelectTrigger>
                <SelectContent>
                  {versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      Version {v.version_number} - {v.version_label || `Draft ${v.version_number}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={loadVersionData}
              disabled={!versionAId || !versionBId || versionAId === versionBId}
            >
              Compare
            </Button>
          </div>
        </div>

        <ScrollArea className="max-h-[55vh]">
          {versionAData && versionBData ? (
            <div className="p-6">
              <div className="border rounded-lg overflow-hidden">
                <div className="grid grid-cols-[200px_1fr_1fr_80px] bg-muted/50 border-b">
                  <div className="p-3 font-semibold text-sm">Field</div>
                  <div className="p-3 font-semibold text-sm border-l">
                    Version {versionAData.version_number}
                  </div>
                  <div className="p-3 font-semibold text-sm border-l">
                    Version {versionBData.version_number}
                  </div>
                  <div className="p-3 font-semibold text-sm border-l text-center">
                    Change
                  </div>
                </div>

                {comparisonFields.map((field) => {
                  const valueA = versionAData[field.key];
                  const valueB = versionBData[field.key];
                  const difference = getDifference(valueA, valueB, field.type);
                  const hasChanges = difference !== "same";

                  return (
                    <div
                      key={field.key}
                      className={`grid grid-cols-[200px_1fr_1fr_80px] border-b last:border-b-0 ${
                        hasChanges ? "bg-amber-50 dark:bg-amber-950/20" : ""
                      }`}
                    >
                      <div className="p-3 font-medium text-sm">{field.label}</div>
                      <div className="p-3 border-l">
                        {field.type === "multiline" ? (
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">
                            {formatValue(valueA, field.type)}
                          </p>
                        ) : (
                          <span className="text-sm">{formatValue(valueA, field.type)}</span>
                        )}
                      </div>
                      <div className="p-3 border-l">
                        {field.type === "multiline" ? (
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">
                            {formatValue(valueB, field.type)}
                          </p>
                        ) : (
                          <span className="text-sm">{formatValue(valueB, field.type)}</span>
                        )}
                      </div>
                      <div className="p-3 border-l flex items-center justify-center">
                        {getChangeIndicator(difference)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ArrowUp className="w-4 h-4 text-emerald-600" />
                  <span>Increased</span>
                </div>
                <div className="flex items-center gap-2">
                  <ArrowDown className="w-4 h-4 text-red-500" />
                  <span>Decreased</span>
                </div>
                <div className="flex items-center gap-2">
                  <Circle className="w-3 h-3 fill-amber-500 text-amber-500" />
                  <span>Changed</span>
                </div>
                <div className="flex items-center gap-2">
                  <Minus className="w-4 h-4 text-muted-foreground" />
                  <span>No change</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <ArrowLeftRight className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select two versions and click "Compare" to see differences.</p>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
