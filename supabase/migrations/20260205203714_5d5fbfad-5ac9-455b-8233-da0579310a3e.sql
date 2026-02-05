-- Add project_id to presales_requests for linking requests to projects
ALTER TABLE public.presales_requests 
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL;

-- Add index for project lookups
CREATE INDEX IF NOT EXISTS idx_presales_requests_project ON public.presales_requests(project_id);