-- ============================================================================
-- QUOTE-CONVERSATION LINK TABLE
-- Track which quotes came from which conversations for seamless continuation
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.quote_conversation_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  
  -- Link Metadata
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  user_continued BOOLEAN DEFAULT false,
  continued_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent duplicate links
  UNIQUE(quote_id, conversation_id)
);

-- Indexes for efficient lookups
CREATE INDEX IF NOT EXISTS idx_quote_conv_links_quote ON public.quote_conversation_links(quote_id);
CREATE INDEX IF NOT EXISTS idx_quote_conv_links_conv ON public.quote_conversation_links(conversation_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.quote_conversation_links ENABLE ROW LEVEL SECURITY;

-- Users can view links for their own quotes
CREATE POLICY "Users can view own quote-conversation links"
ON public.quote_conversation_links FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.quotes
    WHERE id = quote_conversation_links.quote_id
    AND user_id = auth.uid()
  )
);

-- Users can insert links for their own quotes
CREATE POLICY "Users can create own quote-conversation links"
ON public.quote_conversation_links FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.quotes
    WHERE id = quote_conversation_links.quote_id
    AND user_id = auth.uid()
  )
);

-- Users can update links for their own quotes
CREATE POLICY "Users can update own quote-conversation links"
ON public.quote_conversation_links FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.quotes
    WHERE id = quote_conversation_links.quote_id
    AND user_id = auth.uid()
  )
);

-- Users can delete links for their own quotes
CREATE POLICY "Users can delete own quote-conversation links"
ON public.quote_conversation_links FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.quotes
    WHERE id = quote_conversation_links.quote_id
    AND user_id = auth.uid()
  )
);