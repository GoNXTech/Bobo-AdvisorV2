-- Add lifecycle management fields to quotes table
ALTER TABLE public.quotes 
ADD COLUMN IF NOT EXISTS stage TEXT NOT NULL DEFAULT 'received',
ADD COLUMN IF NOT EXISTS stage_history JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS expiration_period_days INTEGER NOT NULL DEFAULT 30,
ADD COLUMN IF NOT EXISTS is_renewal BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS original_quote_id UUID REFERENCES public.quotes(id),
ADD COLUMN IF NOT EXISTS renewal_date DATE,
ADD COLUMN IF NOT EXISTS budget_cycle TEXT,
ADD COLUMN IF NOT EXISTS budget_cycle_custom JSONB;

-- Add check constraint for valid stages
ALTER TABLE public.quotes 
ADD CONSTRAINT valid_stage CHECK (stage IN ('received', 'evaluating', 'validated', 'approval', 'procure', 'expired'));

-- Add index for stage filtering
CREATE INDEX IF NOT EXISTS idx_quotes_stage ON public.quotes(stage);
CREATE INDEX IF NOT EXISTS idx_quotes_expires_at ON public.quotes(expires_at);