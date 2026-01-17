import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Mail } from "lucide-react";
import { toast } from "sonner";

interface QuoteProduct {
  name: string;
  price: number;
  msrp: number;
  tier: string;
  specifications?: Record<string, string>;
}

interface EmailQuoteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: {
    id: string;
    quote_number: string;
    products: QuoteProduct[];
    total_amount: number;
    expires_at: string;
  };
}

export const EmailQuoteModal = ({
  open,
  onOpenChange,
  quote,
}: EmailQuoteModalProps) => {
  const product = quote.products[0];
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(`Quote for ${product?.name || "Products"}`);
  const [message, setMessage] = useState("");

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

  const handleSendEmail = () => {
    if (!email) {
      toast.error("Please enter an email address");
      return;
    }

    // Build email body
    const quoteUrl = `https://nxt.app/quotes/${quote.id}`;
    
    let body = `
Hello,

I wanted to share this quote with you from NXT Hub.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
QUOTE DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Quote Number: ${quote.quote_number}
Total Amount: ${formatPrice(quote.total_amount)}
Valid Until: ${formatDate(quote.expires_at)}

PRODUCTS INCLUDED:
`;

    quote.products.forEach((prod, index) => {
      body += `
${index + 1}. ${prod.name}
   Price: ${formatPrice(prod.price)}
   MSRP: ${formatPrice(prod.msrp)}
   Tier: ${prod.tier.charAt(0).toUpperCase() + prod.tier.slice(1)}`;
      
      if (prod.specifications) {
        body += `\n   Specifications:`;
        Object.entries(prod.specifications).forEach(([key, value]) => {
          body += `\n      • ${key}: ${value}`;
        });
      }
    });

    body += `

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

View Full Quote: ${quoteUrl}`;

    if (message) {
      body += `

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ADDITIONAL MESSAGE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${message}`;
    }

    body += `

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Powered by NXT Hub
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

    // Create mailto link
    const mailtoLink = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    // Open email client
    window.location.href = mailtoLink;
    
    toast.success("Opening your email client...");
    onOpenChange(false);
    
    // Reset form
    setEmail("");
    setMessage("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Email This Quote
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="email">To</Label>
            <Input
              id="email"
              type="email"
              placeholder="recipient@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Additional Message (optional)</Label>
            <Textarea
              id="message"
              placeholder="Add a personal message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
            />
          </div>
          <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
            <p className="font-medium mb-1">Quote details will include:</p>
            <ul className="list-disc list-inside space-y-0.5 text-xs">
              <li>Quote number and total amount</li>
              <li>Product details and specifications</li>
              <li>Expiration date</li>
              <li>Link to view full quote</li>
            </ul>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSendEmail}>
            <Mail className="w-4 h-4 mr-2" />
            Send Email
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
