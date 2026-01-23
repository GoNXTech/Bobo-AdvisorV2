-- Create deal_registrations table for vendor deal tracking
CREATE TABLE IF NOT EXISTS public.deal_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  vendor TEXT NOT NULL,
  deal_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'approved', 'rejected', 'expired')),
  customer_name TEXT,
  opportunity_value NUMERIC,
  close_date DATE,
  submission_date TIMESTAMPTZ DEFAULT now(),
  approval_date TIMESTAMPTZ,
  rejection_reason TEXT,
  arrow_reference TEXT,
  vendor_reference TEXT,
  protected_margin NUMERIC(5, 2),
  rebate_percentage NUMERIC(5, 2),
  approval_expected_date DATE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for deal_registrations
CREATE INDEX IF NOT EXISTS idx_deal_registrations_user ON public.deal_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_deal_registrations_quote ON public.deal_registrations(quote_id);
CREATE INDEX IF NOT EXISTS idx_deal_registrations_status ON public.deal_registrations(status);
CREATE INDEX IF NOT EXISTS idx_deal_registrations_vendor ON public.deal_registrations(vendor);

-- Enable RLS on deal_registrations
ALTER TABLE public.deal_registrations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for deal_registrations
CREATE POLICY "Users can view own deal registrations"
ON public.deal_registrations FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own deal registrations"
ON public.deal_registrations FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own deal registrations"
ON public.deal_registrations FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own deal registrations"
ON public.deal_registrations FOR DELETE
USING (auth.uid() = user_id);

-- Add new columns to purchase_orders if they don't exist
ALTER TABLE public.purchase_orders 
ADD COLUMN IF NOT EXISTS arrow_order_id TEXT,
ADD COLUMN IF NOT EXISTS arrow_confirmation TEXT,
ADD COLUMN IF NOT EXISTS shipping_address JSONB,
ADD COLUMN IF NOT EXISTS billing_address JSONB,
ADD COLUMN IF NOT EXISTS payment_terms TEXT DEFAULT 'NET30',
ADD COLUMN IF NOT EXISTS shipping_method TEXT,
ADD COLUMN IF NOT EXISTS deal_registration_id UUID REFERENCES public.deal_registrations(id),
ADD COLUMN IF NOT EXISTS workflow_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS workflow_steps JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS error_message TEXT,
ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ;

-- Create purchase_order_items table for line items
CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC NOT NULL,
  total_price NUMERIC NOT NULL,
  vendor TEXT,
  specifications JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for purchase_order_items
CREATE INDEX IF NOT EXISTS idx_po_items_po ON public.purchase_order_items(po_id);

-- Enable RLS on purchase_order_items
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for purchase_order_items
CREATE POLICY "Users can view own PO items"
ON public.purchase_order_items FOR SELECT
USING (
  po_id IN (SELECT id FROM public.purchase_orders WHERE user_id = auth.uid())
);

CREATE POLICY "Users can create own PO items"
ON public.purchase_order_items FOR INSERT
WITH CHECK (
  po_id IN (SELECT id FROM public.purchase_orders WHERE user_id = auth.uid())
);

CREATE POLICY "Users can update own PO items"
ON public.purchase_order_items FOR UPDATE
USING (
  po_id IN (SELECT id FROM public.purchase_orders WHERE user_id = auth.uid())
);

CREATE POLICY "Users can delete own PO items"
ON public.purchase_order_items FOR DELETE
USING (
  po_id IN (SELECT id FROM public.purchase_orders WHERE user_id = auth.uid())
);

-- Add inventory tracking columns to quotes table
ALTER TABLE public.quotes
ADD COLUMN IF NOT EXISTS deal_registration_id UUID REFERENCES public.deal_registrations(id),
ADD COLUMN IF NOT EXISTS deal_registration_status TEXT,
ADD COLUMN IF NOT EXISTS inventory_status JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS last_inventory_check TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS purchased_at TIMESTAMPTZ;

-- Trigger for updated_at on deal_registrations
CREATE TRIGGER update_deal_registrations_updated_at
BEFORE UPDATE ON public.deal_registrations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();