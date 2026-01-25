-- Drop the overly permissive policy and replace with more restrictive one
DROP POLICY IF EXISTS "Service role can insert notifications" ON public.user_notifications;

-- Create a proper insert policy that still allows authenticated service role operations
-- The service role bypasses RLS anyway, so we only need a policy for regular inserts
CREATE POLICY "Users can insert their own notifications"
ON public.user_notifications FOR INSERT
WITH CHECK (auth.uid() = user_id);