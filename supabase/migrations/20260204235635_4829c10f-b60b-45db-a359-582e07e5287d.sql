-- Create table for pre-sales engineer requests
CREATE TABLE public.presales_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  request_number TEXT NOT NULL UNIQUE,
  
  -- Contact info
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL,
  phone TEXT,
  
  -- Request details
  description TEXT NOT NULL,
  wizard_context JSONB,
  
  -- Contact preferences
  preferred_contact_method TEXT NOT NULL CHECK (preferred_contact_method IN ('email', 'phone', 'both')),
  best_time_to_reach TEXT,
  timezone TEXT,
  
  -- File attachments
  attachments JSONB DEFAULT '[]'::jsonb,
  
  -- Routing and status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'in_progress', 'resolved', 'closed')),
  assigned_to TEXT,
  assigned_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  source_page TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.presales_requests ENABLE ROW LEVEL SECURITY;

-- Users can view their own requests
CREATE POLICY "Users can view their own presales requests"
ON public.presales_requests
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create requests
CREATE POLICY "Users can create presales requests"
ON public.presales_requests
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Admins can view all requests (fixed argument order)
CREATE POLICY "Admins can view all presales requests"
ON public.presales_requests
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can update all requests (fixed argument order)
CREATE POLICY "Admins can update all presales requests"
ON public.presales_requests
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Create storage bucket for presales attachments
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('presales-attachments', 'presales-attachments', false, 10485760);

-- Storage policies for presales attachments
CREATE POLICY "Users can upload presales attachments"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'presales-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own presales attachments"
ON storage.objects
FOR SELECT
USING (bucket_id = 'presales-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admins can view all presales attachments"
ON storage.objects
FOR SELECT
USING (bucket_id = 'presales-attachments' AND public.has_role(auth.uid(), 'admin'));

-- Function to generate request number
CREATE OR REPLACE FUNCTION public.generate_presales_request_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.request_number := 'PSR-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger to auto-generate request number
CREATE TRIGGER set_presales_request_number
BEFORE INSERT ON public.presales_requests
FOR EACH ROW
EXECUTE FUNCTION public.generate_presales_request_number();

-- Trigger to update updated_at
CREATE TRIGGER update_presales_requests_updated_at
BEFORE UPDATE ON public.presales_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();