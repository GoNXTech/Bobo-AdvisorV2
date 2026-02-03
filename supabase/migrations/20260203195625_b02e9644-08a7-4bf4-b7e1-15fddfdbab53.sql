-- ============================================================================
-- BUSINESS CASE VERSIONS TABLE
-- Track all saved versions of business cases
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.business_case_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_case_id UUID REFERENCES public.business_cases(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  
  -- Version Information
  version_number INTEGER NOT NULL,
  version_label TEXT,
  
  -- Snapshot Data
  project_name TEXT NOT NULL,
  problem_statement TEXT,
  proposed_solution TEXT,
  total_investment NUMERIC NOT NULL DEFAULT 0,
  annual_savings NUMERIC NOT NULL DEFAULT 0,
  implementation_time TEXT,
  target_audience TEXT,
  urgency TEXT,
  risks TEXT,
  expected_benefits TEXT,
  
  -- Content sections
  executive_summary TEXT,
  current_situation TEXT,
  productivity_improvements TEXT,
  risk_mitigation TEXT,
  competitive_advantage TEXT,
  
  -- Calculated Metrics (at time of save)
  roi_percentage NUMERIC,
  payback_period_months NUMERIC,
  
  -- Generated Document (if generated at this version)
  generated_document JSONB,
  
  -- Version Metadata
  is_draft BOOLEAN DEFAULT true,
  is_current BOOLEAN DEFAULT false,
  save_type TEXT DEFAULT 'manual',
  change_summary TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

-- Indexes
CREATE INDEX idx_business_case_versions_case ON public.business_case_versions(business_case_id);
CREATE INDEX idx_business_case_versions_version ON public.business_case_versions(business_case_id, version_number);
CREATE INDEX idx_business_case_versions_current ON public.business_case_versions(business_case_id, is_current);
CREATE INDEX idx_business_case_versions_created ON public.business_case_versions(created_at DESC);

-- Unique constraint: only one current version per business case
CREATE UNIQUE INDEX idx_business_case_versions_current_unique 
ON public.business_case_versions(business_case_id) 
WHERE is_current = true;

-- ============================================================================
-- UPDATE BUSINESS CASES TABLE
-- Add version tracking fields
-- ============================================================================

ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS current_version_id UUID;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS version_count INTEGER DEFAULT 1;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS last_draft_saved_at TIMESTAMPTZ;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS is_draft BOOLEAN DEFAULT true;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS problem_statement TEXT;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS implementation_time TEXT;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS target_audience TEXT;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS urgency TEXT;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS risks TEXT;
ALTER TABLE public.business_cases ADD COLUMN IF NOT EXISTS expected_benefits TEXT;

-- ============================================================================
-- FUNCTION: Get next version number
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_next_version_number(p_business_case_id UUID)
RETURNS INTEGER AS $$
DECLARE
  next_version INTEGER;
BEGIN
  SELECT COALESCE(MAX(version_number), 0) + 1
  INTO next_version
  FROM public.business_case_versions
  WHERE business_case_id = p_business_case_id;
  
  RETURN next_version;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- FUNCTION: Clean up old versions (keep last 5)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cleanup_old_versions(p_business_case_id UUID)
RETURNS VOID AS $$
BEGIN
  DELETE FROM public.business_case_versions
  WHERE id IN (
    SELECT id
    FROM public.business_case_versions
    WHERE business_case_id = p_business_case_id
    AND is_current = false
    ORDER BY version_number DESC
    OFFSET 4
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- FUNCTION: Mark version as current
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_current_version(p_version_id UUID)
RETURNS VOID AS $$
DECLARE
  v_business_case_id UUID;
BEGIN
  SELECT business_case_id INTO v_business_case_id
  FROM public.business_case_versions
  WHERE id = p_version_id;
  
  UPDATE public.business_case_versions
  SET is_current = false
  WHERE business_case_id = v_business_case_id;
  
  UPDATE public.business_case_versions
  SET is_current = true
  WHERE id = p_version_id;
  
  UPDATE public.business_cases
  SET current_version_id = p_version_id
  WHERE id = v_business_case_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.business_case_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own business case versions"
ON public.business_case_versions FOR SELECT
USING (
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1 FROM public.business_cases
    WHERE id = business_case_versions.business_case_id
    AND user_id = auth.uid()
  )
);

CREATE POLICY "Users can create versions for own business cases"
ON public.business_case_versions FOR INSERT
WITH CHECK (
  auth.uid() = user_id
);

CREATE POLICY "Users can update own versions"
ON public.business_case_versions FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own versions"
ON public.business_case_versions FOR DELETE
USING (auth.uid() = user_id);