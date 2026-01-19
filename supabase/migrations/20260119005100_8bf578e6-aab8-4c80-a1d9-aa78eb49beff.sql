-- Add conversation_id to quotes table to properly track which conversation created a quote
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS conversation_id uuid REFERENCES public.conversations(id) ON DELETE SET NULL;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_quotes_conversation_id ON public.quotes(conversation_id);
CREATE INDEX IF NOT EXISTS idx_quotes_project_id ON public.quotes(project_id);
CREATE INDEX IF NOT EXISTS idx_business_cases_project_id ON public.business_cases(project_id);