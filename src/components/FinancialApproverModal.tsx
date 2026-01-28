import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Plus, Check, User, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Json } from "@/integrations/supabase/types";

interface Approver {
  name: string;
  email: string;
  title: string;
}

interface QuoteProduct {
  name?: string;
  price?: number;
  msrp?: number;
  tier?: string;
}

interface FinancialApproverModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: {
    id: string;
    quote_number: string;
    total_amount: number;
    products: QuoteProduct[];
  };
  onSuccess: () => void;
}

export const FinancialApproverModal = ({
  open,
  onOpenChange,
  quote,
  onSuccess,
}: FinancialApproverModalProps) => {
  const [savedApprovers, setSavedApprovers] = useState<Approver[]>([]);
  const [selectedApprover, setSelectedApprover] = useState<Approver | null>(null);
  const [showAddNew, setShowAddNew] = useState(false);
  const [newApprover, setNewApprover] = useState<Approver>({
    name: "",
    email: "",
    title: "",
  });
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadSavedApprovers();
    }
  }, [open]);

  async function loadSavedApprovers() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("financial_approvers")
        .eq("id", user.id)
        .single();

      if (profile?.financial_approvers && Array.isArray(profile.financial_approvers)) {
        setSavedApprovers(profile.financial_approvers as unknown as Approver[]);
      }
    } catch (error) {
      console.error("Error loading approvers:", error);
    }
  }

  async function saveNewApprover(approver: Approver) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const updatedApprovers = [...savedApprovers, approver];

    await supabase
      .from("profiles")
      .update({ financial_approvers: updatedApprovers as unknown as Json })
      .eq("id", user.id);

    setSavedApprovers(updatedApprovers);
  }

  function generateApprovalToken() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 12)}`;
  }

  async function handleSendApprovalRequest() {
    const approver = selectedApprover || (newApprover.email ? newApprover : null);
    
    if (!approver) {
      toast({
        title: "Select an Approver",
        description: "Please select or add a financial approver.",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Save new approver if needed
      if (!selectedApprover && newApprover.email) {
        await saveNewApprover(newApprover);
      }

      // Generate approval token
      const approvalToken = generateApprovalToken();

      // Update quote
      const { error: updateError } = await supabase
        .from("quotes")
        .update({
          stage: "approval",
          financial_approver_email: approver.email,
          financial_approver_name: approver.name || approver.email,
          approval_requested_at: new Date().toISOString(),
          approval_token: approvalToken,
        })
        .eq("id", quote.id);

      if (updateError) throw updateError;

      // Record in history
      await supabase.from("quote_approval_history").insert([{
        quote_id: quote.id,
        action: "approval_requested" as const,
        actor_email: user.email || "unknown",
        actor_name: user.user_metadata?.full_name || null,
        notes: `Approval requested from ${approver.name || approver.email}`,
        metadata: { approver } as unknown as Json,
      }]);

      // Call edge function to send email
      const { error: emailError } = await supabase.functions.invoke("send-approval-email", {
        body: {
          to: approver.email,
          approver_name: approver.name,
          quote_id: quote.id,
          quote_number: quote.quote_number,
          total_amount: quote.total_amount,
          requester_name: user.user_metadata?.full_name || user.email,
          approval_token: approvalToken,
        },
      });

      if (emailError) {
        console.error("Email send error:", emailError);
        // Don't throw - quote is already updated
      }

      toast({
        title: "Approval Request Sent",
        description: `Email sent to ${approver.name || approver.email}`,
      });

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("Error sending approval request:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send approval request",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  }

  const productName = quote.products?.[0]?.name || quote.quote_number;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Request Financial Approval</DialogTitle>
          <DialogDescription>
            Select a financial decision maker to approve this{" "}
            <span className="font-semibold text-primary">
              ${quote.total_amount.toLocaleString()}
            </span>{" "}
            purchase.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Saved Approvers */}
          {savedApprovers.length > 0 && !showAddNew && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Saved Approvers</Label>
              {savedApprovers.map((approver, index) => (
                <div
                  key={index}
                  className={`flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer transition-all ${
                    selectedApprover === approver
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setSelectedApprover(approver)}
                >
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{approver.name}</p>
                    {approver.title && (
                      <p className="text-xs text-primary font-medium">{approver.title}</p>
                    )}
                    <p className="text-xs text-muted-foreground truncate">{approver.email}</p>
                  </div>
                  {selectedApprover === approver && (
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Add New Approver Button */}
          {!showAddNew && (
            <Button
              variant="outline"
              className="w-full border-dashed"
              onClick={() => {
                setShowAddNew(true);
                setSelectedApprover(null);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Approver
            </Button>
          )}

          {/* Add New Approver Form */}
          {showAddNew && (
            <div className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Add New Approver</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowAddNew(false);
                    setNewApprover({ name: "", email: "", title: "" });
                  }}
                >
                  Cancel
                </Button>
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="name" className="text-xs">Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Jeff Acorn"
                    value={newApprover.name}
                    onChange={(e) => setNewApprover({ ...newApprover, name: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="title" className="text-xs">Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., CFO"
                    value={newApprover.title}
                    onChange={(e) => setNewApprover({ ...newApprover, title: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-xs">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="e.g., jeff.acorn@company.com"
                    value={newApprover.email}
                    onChange={(e) => setNewApprover({ ...newApprover, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <Button
                className="w-full"
                variant="secondary"
                disabled={!newApprover.email}
                onClick={() => {
                  if (newApprover.email) {
                    setSelectedApprover(newApprover);
                    setShowAddNew(false);
                  }
                }}
              >
                Use This Approver
              </Button>
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleSendApprovalRequest}
            disabled={isSending || (!selectedApprover && !newApprover.email)}
            className="flex-1"
          >
            {isSending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Mail className="w-4 h-4 mr-2" />
                Send Request
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
