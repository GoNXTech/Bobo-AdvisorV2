-- Add approval tracking columns to quotes table
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS evaluation_started_at TIMESTAMPTZ;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS financial_approver_email TEXT;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS financial_approver_name TEXT;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS approval_requested_at TIMESTAMPTZ;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS approval_token TEXT UNIQUE;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS approved_by_email TEXT;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS approval_notes TEXT;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS denied_at TIMESTAMPTZ;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS denial_reason TEXT;

-- Add financial_approvers to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS financial_approvers JSONB DEFAULT '[]'::jsonb;

-- Create quote_approval_history table
CREATE TABLE IF NOT EXISTS public.quote_approval_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('evaluation_started', 'approval_requested', 'approved', 'denied', 're_requested')),
  actor_email TEXT NOT NULL,
  actor_name TEXT,
  notes TEXT,
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_quote_approval_history_quote ON public.quote_approval_history(quote_id);
CREATE INDEX IF NOT EXISTS idx_quote_approval_history_action ON public.quote_approval_history(action);
CREATE INDEX IF NOT EXISTS idx_quotes_approval_token ON public.quotes(approval_token);

-- Enable RLS on quote_approval_history
ALTER TABLE public.quote_approval_history ENABLE ROW LEVEL SECURITY;

-- RLS policies for quote_approval_history
CREATE POLICY "Users can view approval history for own quotes"
ON public.quote_approval_history FOR SELECT
USING (
  quote_id IN (
    SELECT id FROM public.quotes WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert approval history for own quotes"
ON public.quote_approval_history FOR INSERT
WITH CHECK (
  quote_id IN (
    SELECT id FROM public.quotes WHERE user_id = auth.uid()
  )
);