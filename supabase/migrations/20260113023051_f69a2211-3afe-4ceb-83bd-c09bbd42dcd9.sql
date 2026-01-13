-- Create business_cases table for storing generated business cases
CREATE TABLE public.business_cases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  related_quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
  
  -- Financial data
  total_investment NUMERIC NOT NULL DEFAULT 0,
  annual_savings NUMERIC NOT NULL DEFAULT 0,
  roi_percentage NUMERIC NOT NULL DEFAULT 0,
  payback_period NUMERIC DEFAULT NULL,
  
  -- Sections content
  executive_summary TEXT,
  current_situation TEXT,
  proposed_solution TEXT,
  productivity_improvements TEXT,
  risk_mitigation TEXT,
  competitive_advantage TEXT,
  
  -- Metadata
  pdf_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.business_cases ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own business cases"
ON public.business_cases FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own business cases"
ON public.business_cases FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own business cases"
ON public.business_cases FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own business cases"
ON public.business_cases FOR DELETE
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_business_cases_updated_at
BEFORE UPDATE ON public.business_cases
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();