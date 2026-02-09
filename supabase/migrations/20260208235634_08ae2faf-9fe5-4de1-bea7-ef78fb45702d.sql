-- Fix overly permissive RLS policies

-- Drop the permissive policies
DROP POLICY IF EXISTS "Users view pricing" ON public.pricing_cache;
DROP POLICY IF EXISTS "Insert api logs" ON public.api_request_log;

-- Create more restrictive policies for pricing cache
-- Only authenticated users can view pricing (already restricted by TO authenticated)
CREATE POLICY "Authenticated users view pricing" 
ON public.pricing_cache FOR SELECT 
TO authenticated 
USING (auth.uid() IS NOT NULL);

-- API logs insert - only allow if user is authenticated and the log references their quote
CREATE POLICY "Authenticated users insert api logs" 
ON public.api_request_log FOR INSERT 
TO authenticated 
WITH CHECK (
  auth.uid() IS NOT NULL AND (
    related_quote_id IS NULL OR 
    related_quote_id IN (SELECT id FROM public.quotes WHERE user_id = auth.uid())
  )
);