-- Add missing columns to presales_requests for SLA tracking and priority
ALTER TABLE public.presales_requests 
ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal',
ADD COLUMN IF NOT EXISTS sla_response_due_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS first_response_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS response_time_minutes integer,
ADD COLUMN IF NOT EXISTS estimated_deal_value numeric DEFAULT 0;

-- Create activity tracking table for presales requests
CREATE TABLE IF NOT EXISTS public.presales_request_activities (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.presales_requests(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  description text,
  performed_by uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on activities
ALTER TABLE public.presales_request_activities ENABLE ROW LEVEL SECURITY;

-- Admins can manage all activities
CREATE POLICY "Admins can manage all activities" ON public.presales_request_activities
FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Users can view activities for their own requests
CREATE POLICY "Users can view own request activities" ON public.presales_request_activities
FOR SELECT USING (
  request_id IN (
    SELECT id FROM public.presales_requests WHERE user_id = auth.uid()
  )
);

-- Create function to calculate SLA due date (4 business hours)
CREATE OR REPLACE FUNCTION public.calculate_sla_due_date(created timestamp with time zone)
RETURNS timestamp with time zone
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  due_date timestamp with time zone;
BEGIN
  -- Simple 4-hour SLA from creation for now
  due_date := created + interval '4 hours';
  RETURN due_date;
END;
$$;

-- Create trigger to set SLA due date on insert
CREATE OR REPLACE FUNCTION public.set_presales_sla_due_date()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.sla_response_due_at := public.calculate_sla_due_date(COALESCE(NEW.created_at, now()));
  RETURN NEW;
END;
$$;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS set_presales_sla_trigger ON public.presales_requests;
CREATE TRIGGER set_presales_sla_trigger
BEFORE INSERT ON public.presales_requests
FOR EACH ROW
EXECUTE FUNCTION public.set_presales_sla_due_date();

-- Update existing requests with SLA due dates
UPDATE public.presales_requests 
SET sla_response_due_at = public.calculate_sla_due_date(created_at)
WHERE sla_response_due_at IS NULL;

-- Enable realtime for presales_requests
ALTER PUBLICATION supabase_realtime ADD TABLE public.presales_requests;