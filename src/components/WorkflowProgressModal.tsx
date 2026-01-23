import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle,
  XCircle,
  Loader2,
  Package,
  FileText,
  Clock,
  Send,
  Mail,
  RefreshCw,
  Shield,
  ShoppingCart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { WorkflowStep, WorkflowResult } from "@/lib/arrowApi";

interface WorkflowProgressModalProps {
  open: boolean;
  onClose: () => void;
  workflow: WorkflowResult | null;
  onComplete?: () => void;
}

const stepIcons: Record<string, React.ElementType> = {
  "Validate Quote": FileText,
  "Check Inventory": Package,
  "Submit Deal Registration": Shield,
  "Deal Approval": Clock,
  "Generate Purchase Order": ShoppingCart,
  "Submit to Arrow": Send,
  "Send Confirmation": Mail,
  "Update Status": RefreshCw,
};

const stepDescriptions: Record<string, string> = {
  "Validate Quote": "Verifying quote validity and required information",
  "Check Inventory": "Checking real-time inventory availability",
  "Submit Deal Registration": "Registering deal with vendor for margin protection",
  "Deal Approval": "Waiting for vendor deal approval",
  "Generate Purchase Order": "Creating purchase order document",
  "Submit to Arrow": "Submitting order to Arrow Electronics",
  "Send Confirmation": "Sending email confirmation",
  "Update Status": "Updating quote and order status",
};

export const WorkflowProgressModal = ({
  open,
  onClose,
  workflow,
  onComplete,
}: WorkflowProgressModalProps) => {
  const [animatedStep, setAnimatedStep] = useState(0);

  useEffect(() => {
    if (workflow?.steps) {
      const completedSteps = workflow.steps.filter(
        (s) => s.status === "completed" || s.status === "warning"
      ).length;
      
      // Animate progress
      const timer = setTimeout(() => {
        if (animatedStep < completedSteps) {
          setAnimatedStep(animatedStep + 1);
        }
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [workflow?.steps, animatedStep]);

  useEffect(() => {
    if (workflow?.status === "completed" && onComplete) {
      const timer = setTimeout(onComplete, 1500);
      return () => clearTimeout(timer);
    }
  }, [workflow?.status, onComplete]);

  if (!workflow) return null;

  const totalSteps = 8;
  const completedSteps = workflow.steps.filter(
    (s) => s.status === "completed" || s.status === "warning"
  ).length;
  const progress = (completedSteps / totalSteps) * 100;
  const isComplete = workflow.status === "completed";
  const isFailed = workflow.status === "failed";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isComplete ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-500" />
                Purchase Order Submitted
              </>
            ) : isFailed ? (
              <>
                <XCircle className="w-5 h-5 text-destructive" />
                Workflow Failed
              </>
            ) : (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                Processing Purchase Order
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Progress</span>
              <span>{completedSteps} of {totalSteps} steps</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Workflow steps */}
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {Array.from({ length: totalSteps }, (_, index) => {
              const step = workflow.steps.find((s) => s.step === index + 1);
              const stepName = step?.name || getDefaultStepName(index + 1);
              const Icon = stepIcons[stepName] || FileText;
              const status = step?.status || "pending";
              const isActive = index === workflow.steps.length;

              return (
                <div
                  key={index}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg transition-all",
                    status === "completed" && "bg-green-500/10",
                    status === "warning" && "bg-amber-500/10",
                    status === "failed" && "bg-destructive/10",
                    isActive && "bg-primary/10 animate-pulse",
                    status === "pending" && !isActive && "opacity-50"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                      status === "completed" && "bg-green-500 text-white",
                      status === "warning" && "bg-amber-500 text-white",
                      status === "failed" && "bg-destructive text-destructive-foreground",
                      isActive && "bg-primary text-primary-foreground",
                      status === "pending" && !isActive && "bg-muted text-muted-foreground"
                    )}
                  >
                    {status === "completed" ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : status === "failed" ? (
                      <XCircle className="w-4 h-4" />
                    ) : isActive ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{stepName}</p>
                    <p className="text-xs text-muted-foreground">
                      {step?.message || stepDescriptions[stepName] || "Pending..."}
                    </p>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Step {index + 1}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Result section */}
          {isComplete && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">Order Submitted Successfully!</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3 text-sm">
                {workflow.poNumber && (
                  <div>
                    <p className="text-muted-foreground">PO Number</p>
                    <p className="font-mono font-medium">{workflow.poNumber}</p>
                  </div>
                )}
                {workflow.arrowOrderId && (
                  <div>
                    <p className="text-muted-foreground">Arrow Order ID</p>
                    <p className="font-mono font-medium">{workflow.arrowOrderId}</p>
                  </div>
                )}
                {workflow.confirmationNumber && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Confirmation</p>
                    <p className="font-mono font-medium">{workflow.confirmationNumber}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {isFailed && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-destructive">
                <XCircle className="w-5 h-5" />
                <span className="font-semibold">Workflow Failed</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                {workflow.error || "An unexpected error occurred. Please try again."}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2">
            {isComplete && (
              <Button onClick={onClose}>
                View Order Details
              </Button>
            )}
            {isFailed && (
              <>
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
                <Button variant="destructive">
                  Retry
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

function getDefaultStepName(step: number): string {
  const names = [
    "Validate Quote",
    "Check Inventory",
    "Submit Deal Registration",
    "Deal Approval",
    "Generate Purchase Order",
    "Submit to Arrow",
    "Send Confirmation",
    "Update Status",
  ];
  return names[step - 1] || `Step ${step}`;
}
