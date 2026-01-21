-- Create purchase_orders table to track PO submissions
CREATE TABLE public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  
  -- PO Details
  po_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_submission',
  -- Status values: pending_submission, submitted, processing, fulfilled, cancelled
  
  total_amount NUMERIC(12, 2),
  vendor TEXT DEFAULT 'Arrow Electronics',
  
  -- Submission details (for future API integration)
  submitted_to_vendor_at TIMESTAMPTZ,
  vendor_order_number TEXT,
  vendor_response JSONB,
  
  -- Fulfillment tracking
  tracking_number TEXT,
  estimated_delivery_date DATE,
  delivered_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for lookups
CREATE INDEX idx_po_quote_id ON public.purchase_orders(quote_id);
CREATE INDEX idx_po_user_id ON public.purchase_orders(user_id);
CREATE INDEX idx_po_status ON public.purchase_orders(status);

-- Enable RLS
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own POs"
  ON public.purchase_orders
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own POs"
  ON public.purchase_orders
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own POs"
  ON public.purchase_orders
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own POs"
  ON public.purchase_orders
  FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_purchase_orders_updated_at
  BEFORE UPDATE ON public.purchase_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();