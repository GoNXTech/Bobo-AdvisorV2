import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sparkles,
  Loader2,
  DollarSign,
  TrendingUp,
  Clock,
  FileText,
  Download,
  Copy,
  CheckCircle,
  AlertTriangle,
  Target,
  Zap,
  Save,
  GitBranch,
  ArrowLeftRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ROISummaryCard } from "@/components/ROISummaryCard";
import { generateBusinessCasePDF } from "@/lib/pdfGenerator";
import { VersionHistoryModal } from "@/components/VersionHistoryModal";
import { CompareVersionsModal } from "@/components/CompareVersionsModal";

interface CreateBusinessCaseModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  editBusinessCaseId?: string | null;
}

interface GeneratedContent {
  executiveSummary: string;
  currentSituation: string;
  proposedSolution: string;
  financialAnalysis: string;
  businessBenefits: string;
  implementationApproach: string;
  risksAndMitigation: string;
  recommendation: string;
}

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
  is_current: boolean;
  is_draft: boolean;
  created_at: string;
}

export const CreateBusinessCaseModal = ({
  open,
  onClose,
  onSuccess,
  editBusinessCaseId,
}: CreateBusinessCaseModalProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    caseName: "",
    problem: "",
    solution: "",
    totalInvestment: "",
    annualSavings: "",
    implementationTime: "",
    targetAudience: "executive",
    urgency: "medium",
    risks: "",
    expectedBenefits: "",
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [savedCaseId, setSavedCaseId] = useState<string | null>(editBusinessCaseId || null);

  // Version control state
  const [versions, setVersions] = useState<BusinessCaseVersion[]>([]);
  const [currentVersion, setCurrentVersion] = useState<BusinessCaseVersion | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showCompareVersions, setShowCompareVersions] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialFormData, setInitialFormData] = useState<typeof formData | null>(null);

  // Calculate ROI metrics
  const roiMetrics = useMemo(() => {
    const investment = parseFloat(formData.totalInvestment) || 0;
    const savings = parseFloat(formData.annualSavings) || 0;

    if (investment === 0 || savings === 0) {
      return { roiPercentage: 0, annualSavings: 0, paybackPeriodMonths: 0, isValid: false };
    }

    return {
      roiPercentage: (savings / investment) * 100,
      annualSavings: savings,
      paybackPeriodMonths: (investment / savings) * 12,
      isValid: true,
    };
  }, [formData.totalInvestment, formData.annualSavings]);

  // Load existing business case and versions
  useEffect(() => {
    if (open && savedCaseId) {
      loadVersionHistory();
    }
  }, [open, savedCaseId]);

  // Track unsaved changes
  useEffect(() => {
    if (initialFormData) {
      const changed = JSON.stringify(formData) !== JSON.stringify(initialFormData);
      setHasUnsavedChanges(changed);
    }
  }, [formData, initialFormData]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setFormData({
        caseName: "",
        problem: "",
        solution: "",
        totalInvestment: "",
        annualSavings: "",
        implementationTime: "",
        targetAudience: "executive",
        urgency: "medium",
        risks: "",
        expectedBenefits: "",
      });
      setGeneratedContent(null);
      setShowPreview(false);
      setSavedCaseId(editBusinessCaseId || null);
      setVersions([]);
      setCurrentVersion(null);
      setLastSaved(null);
      setHasUnsavedChanges(false);
      setInitialFormData(null);
    }
  }, [open, editBusinessCaseId]);

  const loadVersionHistory = useCallback(async () => {
    if (!savedCaseId) return;

    const { data, error } = await supabase
      .from("business_case_versions")
      .select("*")
      .eq("business_case_id", savedCaseId)
      .order("version_number", { ascending: false })
      .limit(5);

    if (error) {
      console.error("Error loading versions:", error);
      return;
    }

    setVersions((data as BusinessCaseVersion[]) || []);

    // Find current version
    const current = data?.find((v: any) => v.is_current);
    if (current) {
      setCurrentVersion(current as BusinessCaseVersion);
      setLastSaved(new Date(current.created_at));
    }
  }, [savedCaseId]);

  const handleLoadVersion = async (versionId: string) => {
    const version = versions.find((v) => v.id === versionId);
    if (!version) return;

    setFormData({
      caseName: version.project_name || "",
      problem: version.problem_statement || "",
      solution: version.proposed_solution || "",
      totalInvestment: version.total_investment?.toString() || "",
      annualSavings: version.annual_savings?.toString() || "",
      implementationTime: version.implementation_time || "",
      targetAudience: version.target_audience || "executive",
      urgency: version.urgency || "medium",
      risks: version.risks || "",
      expectedBenefits: version.expected_benefits || "",
    });

    // Set as current version via RPC
    try {
      await supabase.rpc("set_current_version", { p_version_id: versionId });
      await loadVersionHistory();

      setInitialFormData({
        caseName: version.project_name || "",
        problem: version.problem_statement || "",
        solution: version.proposed_solution || "",
        totalInvestment: version.total_investment?.toString() || "",
        annualSavings: version.annual_savings?.toString() || "",
        implementationTime: version.implementation_time || "",
        targetAudience: version.target_audience || "executive",
        urgency: version.urgency || "medium",
        risks: version.risks || "",
        expectedBenefits: version.expected_benefits || "",
      });
      setHasUnsavedChanges(false);

      toast({
        title: "Version Loaded",
        description: `Loaded version ${version.version_number}`,
      });
    } catch (error) {
      console.error("Error setting current version:", error);
    }
  };

  const handleSaveDraft = async (versionLabel?: string) => {
    if (!formData.caseName.trim()) {
      toast({
        title: "Case Name Required",
        description: "Please enter a case name before saving",
        variant: "destructive",
      });
      return;
    }

    setIsSavingDraft(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: "Please sign in", variant: "destructive" });
        navigate("/auth");
        return;
      }

      let caseId = savedCaseId;

      // Create business case if doesn't exist
      if (!caseId) {
        const { data: newCase, error: caseError } = await supabase
          .from("business_cases")
          .insert({
            user_id: session.user.id,
            project_name: formData.caseName,
            problem_statement: formData.problem,
            proposed_solution: formData.solution,
            total_investment: parseFloat(formData.totalInvestment) || 0,
            annual_savings: parseFloat(formData.annualSavings) || 0,
            roi_percentage: roiMetrics.roiPercentage,
            payback_period: roiMetrics.paybackPeriodMonths,
            implementation_time: formData.implementationTime,
            target_audience: formData.targetAudience,
            urgency: formData.urgency,
            risks: formData.risks,
            expected_benefits: formData.expectedBenefits,
            status: "draft",
            is_draft: true,
          })
          .select()
          .single();

        if (caseError) throw caseError;
        caseId = newCase.id;
        setSavedCaseId(caseId);
      } else {
        // Update existing business case
        await supabase
          .from("business_cases")
          .update({
            project_name: formData.caseName,
            problem_statement: formData.problem,
            proposed_solution: formData.solution,
            total_investment: parseFloat(formData.totalInvestment) || 0,
            annual_savings: parseFloat(formData.annualSavings) || 0,
            roi_percentage: roiMetrics.roiPercentage,
            payback_period: roiMetrics.paybackPeriodMonths,
            implementation_time: formData.implementationTime,
            target_audience: formData.targetAudience,
            urgency: formData.urgency,
            risks: formData.risks,
            expected_benefits: formData.expectedBenefits,
            last_draft_saved_at: new Date().toISOString(),
          })
          .eq("id", caseId);
      }

      // Get next version number
      const { data: versionNumber } = await supabase.rpc("get_next_version_number", {
        p_business_case_id: caseId,
      });

      // Create version snapshot
      const { data: newVersion, error: versionError } = await supabase
        .from("business_case_versions")
        .insert({
          business_case_id: caseId,
          user_id: session.user.id,
          version_number: versionNumber || 1,
          version_label: versionLabel || `Draft ${versionNumber || 1}`,
          project_name: formData.caseName,
          problem_statement: formData.problem,
          proposed_solution: formData.solution,
          total_investment: parseFloat(formData.totalInvestment) || 0,
          annual_savings: parseFloat(formData.annualSavings) || 0,
          implementation_time: formData.implementationTime,
          target_audience: formData.targetAudience,
          urgency: formData.urgency,
          risks: formData.risks,
          expected_benefits: formData.expectedBenefits,
          roi_percentage: roiMetrics.roiPercentage,
          payback_period_months: roiMetrics.paybackPeriodMonths,
          is_draft: true,
          save_type: "manual",
          created_by: session.user.id,
        })
        .select()
        .single();

      if (versionError) throw versionError;

      // Set as current version
      await supabase.rpc("set_current_version", { p_version_id: newVersion.id });

      // Clean up old versions (keep last 5)
      await supabase.rpc("cleanup_old_versions", { p_business_case_id: caseId });

      // Reload version history
      await loadVersionHistory();

      setLastSaved(new Date());
      setHasUnsavedChanges(false);
      setInitialFormData({ ...formData });

      toast({
        title: "Draft Saved",
        description: `Version ${versionNumber || 1} saved successfully`,
      });

    } catch (error: any) {
      console.error("Error saving draft:", error);
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save draft",
        variant: "destructive",
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Reset preview when form changes
    if (showPreview) {
      setShowPreview(false);
      setGeneratedContent(null);
    }
  };

  const validateForm = (): boolean => {
    if (!formData.caseName.trim()) {
      toast({ title: "Missing case name", variant: "destructive" });
      return false;
    }
    if (!formData.problem.trim()) {
      toast({ title: "Missing problem statement", variant: "destructive" });
      return false;
    }
    if (!formData.solution.trim()) {
      toast({ title: "Missing proposed solution", variant: "destructive" });
      return false;
    }
    if (!roiMetrics.isValid) {
      toast({ title: "Enter valid investment and savings amounts", variant: "destructive" });
      return false;
    }
    return true;
  };

  const handleGenerate = async () => {
    if (!validateForm()) return;

    setIsGenerating(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: "Please sign in", variant: "destructive" });
        navigate("/auth");
        return;
      }

      // Call the edge function
      const { data, error } = await supabase.functions.invoke("generate-business-case", {
        body: {
          caseName: formData.caseName,
          problem: formData.problem,
          solution: formData.solution,
          totalInvestment: parseFloat(formData.totalInvestment),
          annualSavings: parseFloat(formData.annualSavings),
          roiPercentage: roiMetrics.roiPercentage,
          paybackPeriodMonths: roiMetrics.paybackPeriodMonths,
          implementationTime: formData.implementationTime,
          targetAudience: formData.targetAudience,
          urgency: formData.urgency,
          risks: formData.risks,
          expectedBenefits: formData.expectedBenefits,
        },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      const content = data.content as GeneratedContent;
      setGeneratedContent(content);

      // Save to database
      const { data: savedCase, error: saveError } = await supabase
        .from("business_cases")
        .insert({
          user_id: session.user.id,
          project_name: formData.caseName,
          total_investment: parseFloat(formData.totalInvestment),
          annual_savings: parseFloat(formData.annualSavings),
          roi_percentage: roiMetrics.roiPercentage,
          payback_period: roiMetrics.paybackPeriodMonths,
          executive_summary: content.executiveSummary,
          current_situation: content.currentSituation,
          proposed_solution: content.proposedSolution,
          productivity_improvements: content.businessBenefits,
          risk_mitigation: content.risksAndMitigation,
          competitive_advantage: content.recommendation,
          status: "draft",
        })
        .select()
        .single();

      if (saveError) throw saveError;

      setSavedCaseId(savedCase.id);
      setShowPreview(true);

      toast({
        title: "Business Case Generated!",
        description: "Your professional document is ready for review.",
      });

    } catch (error: any) {
      console.error("Generation error:", error);
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate business case",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!generatedContent) return;

    generateBusinessCasePDF(
      {
        project_name: formData.caseName,
        total_investment: parseFloat(formData.totalInvestment),
        annual_savings: parseFloat(formData.annualSavings),
        roi_percentage: roiMetrics.roiPercentage,
        payback_period: roiMetrics.paybackPeriodMonths,
        executive_summary: generatedContent.executiveSummary,
        current_situation: generatedContent.currentSituation,
        proposed_solution: generatedContent.proposedSolution,
        productivity_improvements: generatedContent.businessBenefits,
        risk_mitigation: generatedContent.risksAndMitigation,
        competitive_advantage: generatedContent.recommendation,
        created_at: new Date().toISOString(),
      },
      generatedContent
    );

    toast({ title: "PDF Downloaded!", description: "Check your downloads folder." });
  };

  const handleCopyText = () => {
    if (!generatedContent) return;

    const fullText = `
BUSINESS CASE: ${formData.caseName}

EXECUTIVE SUMMARY
${generatedContent.executiveSummary}

CURRENT SITUATION
${generatedContent.currentSituation}

PROPOSED SOLUTION
${generatedContent.proposedSolution}

FINANCIAL ANALYSIS
${generatedContent.financialAnalysis}

BUSINESS BENEFITS
${generatedContent.businessBenefits}

IMPLEMENTATION APPROACH
${generatedContent.implementationApproach}

RISKS & MITIGATION
${generatedContent.risksAndMitigation}

RECOMMENDATION
${generatedContent.recommendation}
    `.trim();

    navigator.clipboard.writeText(fullText);
    toast({ title: "Copied to clipboard!" });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b">
            <DialogTitle className="text-xl flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              {savedCaseId ? "Edit Business Case" : "Create AI-Powered Business Case"}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[calc(90vh-100px)]">
            <div className="p-6 space-y-6">
              {/* Version Status Bar */}
              {savedCaseId && (
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-muted/50 border rounded-xl">
                  <div className="flex flex-wrap items-center gap-3">
                    {currentVersion && (
                      <Badge variant="outline" className="gap-1">
                        <GitBranch className="w-3 h-3" />
                        Version {currentVersion.version_number}
                      </Badge>
                    )}
                    {lastSaved && (
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Last saved {formatTimestamp(lastSaved)}
                      </span>
                    )}
                    {hasUnsavedChanges && (
                      <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Unsaved changes
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowVersionHistory(true)}
                      disabled={versions.length === 0}
                    >
                      <Clock className="w-4 h-4 mr-1" />
                      History ({versions.length})
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCompareVersions(true)}
                      disabled={versions.length < 2}
                    >
                      <ArrowLeftRight className="w-4 h-4 mr-1" />
                      Compare
                    </Button>
                  </div>
                </div>
              )}

              {!showPreview ? (
                <>
                  {/* Form Section */}
                  <div className="grid gap-6">
                    {/* Case Name */}
                    <div className="space-y-2">
                      <Label htmlFor="caseName">Business Case Name *</Label>
                      <Input
                        id="caseName"
                        value={formData.caseName}
                        onChange={(e) => handleInputChange("caseName", e.target.value)}
                        placeholder="e.g., Laptop Refresh Initiative 2024"
                      />
                    </div>

                  {/* Problem Statement */}
                  <div className="space-y-2">
                    <Label htmlFor="problem">Problem Statement *</Label>
                    <Textarea
                      id="problem"
                      value={formData.problem}
                      onChange={(e) => handleInputChange("problem", e.target.value)}
                      placeholder="Describe the business problem or opportunity you're addressing..."
                      rows={3}
                    />
                  </div>

                  {/* Proposed Solution */}
                  <div className="space-y-2">
                    <Label htmlFor="solution">Proposed Solution *</Label>
                    <Textarea
                      id="solution"
                      value={formData.solution}
                      onChange={(e) => handleInputChange("solution", e.target.value)}
                      placeholder="Describe your recommended solution and approach..."
                      rows={3}
                    />
                  </div>

                  {/* Financial Inputs */}
                  <Card className="border-accent/20 bg-accent/5">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-accent" />
                        Financial Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="totalInvestment">Total Investment *</Label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="totalInvestment"
                              type="number"
                              min="0"
                              value={formData.totalInvestment}
                              onChange={(e) => handleInputChange("totalInvestment", e.target.value)}
                              placeholder="100000"
                              className="pl-9"
                            />
                          </div>
                          {formData.totalInvestment && (
                            <p className="text-sm text-accent font-medium">
                              {formatCurrency(parseFloat(formData.totalInvestment))}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="annualSavings">Annual Savings *</Label>
                          <div className="relative">
                            <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="annualSavings"
                              type="number"
                              min="0"
                              value={formData.annualSavings}
                              onChange={(e) => handleInputChange("annualSavings", e.target.value)}
                              placeholder="25000"
                              className="pl-9"
                            />
                          </div>
                          {formData.annualSavings && (
                            <p className="text-sm text-accent font-medium">
                              {formatCurrency(parseFloat(formData.annualSavings))} per year
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Real-time ROI Preview */}
                      {roiMetrics.isValid && (
                        <ROISummaryCard
                          totalInvestment={parseFloat(formData.totalInvestment)}
                          annualSavings={parseFloat(formData.annualSavings)}
                          showInsights={true}
                          showInterpretation={false}
                        />
                      )}
                    </CardContent>
                  </Card>

                  {/* Additional Details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="implementationTime">Implementation Time</Label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="implementationTime"
                          value={formData.implementationTime}
                          onChange={(e) => handleInputChange("implementationTime", e.target.value)}
                          placeholder="e.g., 6 months"
                          className="pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Target Audience</Label>
                      <Select
                        value={formData.targetAudience}
                        onValueChange={(v) => handleInputChange("targetAudience", v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="executive">Executive Leadership</SelectItem>
                          <SelectItem value="finance">Finance Team</SelectItem>
                          <SelectItem value="it">IT Leadership</SelectItem>
                          <SelectItem value="board">Board of Directors</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Urgency</Label>
                      <Select
                        value={formData.urgency}
                        onValueChange={(v) => handleInputChange("urgency", v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Optional Fields */}
                  <div className="space-y-2">
                    <Label htmlFor="risks">Known Risks (Optional)</Label>
                    <Textarea
                      id="risks"
                      value={formData.risks}
                      onChange={(e) => handleInputChange("risks", e.target.value)}
                      placeholder="List any known risks or concerns..."
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="benefits">Expected Benefits (Optional)</Label>
                    <Textarea
                      id="benefits"
                      value={formData.expectedBenefits}
                      onChange={(e) => handleInputChange("expectedBenefits", e.target.value)}
                      placeholder="Describe additional expected benefits..."
                      rows={2}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col items-center gap-4 pt-4 border-t">
                  {/* Save Draft Button */}
                  <div className="flex gap-3 w-full max-w-md">
                    <Button
                      variant="outline"
                      onClick={() => handleSaveDraft()}
                      disabled={isSavingDraft || !formData.caseName.trim()}
                      className="flex-1"
                    >
                      {isSavingDraft ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Draft
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Generate Button */}
                  <Button
                    onClick={handleGenerate}
                    disabled={isGenerating || !roiMetrics.isValid}
                    size="lg"
                    className="w-full max-w-md bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Generating Professional Document...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        Generate Business Case
                      </>
                    )}
                  </Button>
                  {!roiMetrics.isValid && (
                    <p className="text-sm text-muted-foreground">
                      Enter investment and savings to enable generation
                    </p>
                  )}
                </div>
              </>
            ) : (
              /* Preview Section */
              <div className="space-y-6">
                {/* Success Banner */}
                <div className="flex items-center gap-3 p-4 bg-accent/10 border border-accent/20 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-accent" />
                  <div className="flex-1">
                    <p className="font-semibold text-accent">Business Case Generated!</p>
                    <p className="text-sm text-muted-foreground">
                      Your professional document is ready. Review below and download as PDF.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleDownloadPDF} className="bg-accent hover:bg-accent/90">
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                    <Button variant="outline" onClick={handleCopyText}>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Text
                    </Button>
                  </div>
                </div>

                {/* Document Preview */}
                <Card className="border-2">
                  <CardHeader className="border-b bg-gradient-to-r from-primary to-secondary text-primary-foreground rounded-t-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm opacity-80">Business Case</p>
                        <CardTitle className="text-2xl">{formData.caseName}</CardTitle>
                      </div>
                      <div className="text-right text-sm">
                        <p className="opacity-80">Prepared: {new Date().toLocaleDateString()}</p>
                        <p className="font-semibold text-accent-foreground">
                          ROI: {roiMetrics.roiPercentage.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    {/* ROI Summary */}
                    <ROISummaryCard
                      totalInvestment={parseFloat(formData.totalInvestment)}
                      annualSavings={parseFloat(formData.annualSavings)}
                      showInsights={true}
                      showInterpretation={true}
                    />

                    {/* Document Sections */}
                    {generatedContent && (
                      <div className="space-y-6 pt-4">
                        <Section
                          icon={FileText}
                          title="Executive Summary"
                          content={generatedContent.executiveSummary}
                        />
                        <Section
                          icon={Target}
                          title="Current Situation"
                          content={generatedContent.currentSituation}
                        />
                        <Section
                          icon={Zap}
                          title="Proposed Solution"
                          content={generatedContent.proposedSolution}
                        />
                        <Section
                          icon={DollarSign}
                          title="Financial Analysis"
                          content={generatedContent.financialAnalysis}
                        />
                        <Section
                          icon={TrendingUp}
                          title="Business Benefits"
                          content={generatedContent.businessBenefits}
                        />
                        <Section
                          icon={Clock}
                          title="Implementation Approach"
                          content={generatedContent.implementationApproach}
                        />
                        <Section
                          icon={AlertTriangle}
                          title="Risks & Mitigation"
                          content={generatedContent.risksAndMitigation}
                        />
                        <Section
                          icon={CheckCircle}
                          title="Recommendation"
                          content={generatedContent.recommendation}
                          highlight
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="flex justify-center gap-4 pt-4">
                  <Button
                    onClick={handleDownloadPDF}
                    size="lg"
                    className="bg-accent hover:bg-accent/90"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    Download as PDF
                  </Button>
                  <Button variant="outline" size="lg" onClick={handleCopyText}>
                    <Copy className="w-5 h-5 mr-2" />
                    Copy Text
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      setShowPreview(false);
                      setGeneratedContent(null);
                    }}
                  >
                    Edit & Regenerate
                  </Button>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>

    {/* Version History Modal */}
    <VersionHistoryModal
      isOpen={showVersionHistory}
      onClose={() => setShowVersionHistory(false)}
      versions={versions}
      currentVersionId={currentVersion?.id || null}
      onLoadVersion={handleLoadVersion}
    />

    {/* Compare Versions Modal */}
    <CompareVersionsModal
      isOpen={showCompareVersions}
      onClose={() => setShowCompareVersions(false)}
      versions={versions}
      businessCaseId={savedCaseId}
    />
  </>
  );
};

// Section component for document preview
const Section = ({
  icon: Icon,
  title,
  content,
  highlight = false,
}: {
  icon: React.ElementType;
  title: string;
  content: string;
  highlight?: boolean;
}) => (
  <div className={`space-y-3 ${highlight ? "p-4 bg-accent/5 rounded-lg border border-accent/20" : ""}`}>
    <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
      <Icon className={`w-5 h-5 ${highlight ? "text-accent" : "text-muted-foreground"}`} />
      {title}
    </h3>
    <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed pl-7">
      {content}
    </div>
  </div>
);
