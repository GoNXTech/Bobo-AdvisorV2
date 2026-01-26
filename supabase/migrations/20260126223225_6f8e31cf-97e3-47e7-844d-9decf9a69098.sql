-- ============================================================================
-- USER ROLES TABLE (for admin access control)
-- ============================================================================

CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS for user_roles
CREATE POLICY "Users can view own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- BOBO CONVERSATIONS TABLE
-- ============================================================================

CREATE TABLE public.bobo_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_id TEXT NOT NULL,
  conversation_title TEXT,
  conversation_type TEXT CHECK (conversation_type IN (
    'product_search', 'quote_request', 'price_comparison',
    'technical_question', 'budget_planning', 'general_inquiry', 'support'
  )),
  
  started_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  total_messages INTEGER DEFAULT 0,
  user_messages INTEGER DEFAULT 0,
  bobo_messages INTEGER DEFAULT 0,
  
  outcome TEXT CHECK (outcome IN (
    'quote_generated', 'products_recommended', 'question_answered',
    'no_resolution', 'abandoned', 'converted_to_purchase'
  )),
  quote_generated_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
  business_case_generated_id UUID REFERENCES public.business_cases(id) ON DELETE SET NULL,
  
  user_company TEXT,
  user_company_size TEXT,
  user_industry TEXT,
  user_role TEXT,
  
  user_satisfaction_rating INTEGER CHECK (user_satisfaction_rating BETWEEN 1 AND 5),
  bobo_helpfulness_rating INTEGER CHECK (bobo_helpfulness_rating BETWEEN 1 AND 5),
  conversation_quality_score DECIMAL(3,2),
  
  contained_pricing_questions BOOLEAN DEFAULT FALSE,
  contained_technical_questions BOOLEAN DEFAULT FALSE,
  contained_budget_constraints BOOLEAN DEFAULT FALSE,
  contained_competitor_mentions BOOLEAN DEFAULT FALSE,
  contained_urgency_signals BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bobo_conversations_user ON public.bobo_conversations(user_id);
CREATE INDEX idx_bobo_conversations_session ON public.bobo_conversations(session_id);
CREATE INDEX idx_bobo_conversations_type ON public.bobo_conversations(conversation_type);
CREATE INDEX idx_bobo_conversations_outcome ON public.bobo_conversations(outcome);
CREATE INDEX idx_bobo_conversations_date ON public.bobo_conversations(started_at);

ALTER TABLE public.bobo_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations"
ON public.bobo_conversations FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversations"
ON public.bobo_conversations FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
ON public.bobo_conversations FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all conversations"
ON public.bobo_conversations FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- BOBO MESSAGES TABLE
-- ============================================================================

CREATE TABLE public.bobo_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.bobo_conversations(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  message_text TEXT NOT NULL,
  message_sequence INTEGER NOT NULL,
  parent_message_id UUID REFERENCES public.bobo_messages(id) ON DELETE SET NULL,
  
  detected_intent TEXT CHECK (detected_intent IN (
    'product_inquiry', 'price_inquiry', 'comparison_request',
    'technical_specification', 'budget_discussion', 'timeline_discussion',
    'vendor_inquiry', 'general_question', 'follow_up', 'clarification'
  )),
  confidence_score DECIMAL(3,2),
  
  mentioned_products JSONB,
  mentioned_vendors JSONB,
  mentioned_price_range JSONB,
  mentioned_quantity INTEGER,
  mentioned_timeline TEXT,
  mentioned_budget DECIMAL(12,2),
  
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', 'frustrated')),
  sentiment_score DECIMAL(3,2),
  
  shows_price_sensitivity BOOLEAN DEFAULT FALSE,
  shows_urgency BOOLEAN DEFAULT FALSE,
  shows_decision_authority BOOLEAN DEFAULT FALSE,
  shows_technical_expertise BOOLEAN DEFAULT FALSE,
  mentions_competition BOOLEAN DEFAULT FALSE,
  
  was_helpful BOOLEAN,
  response_time_ms INTEGER,
  tokens_used INTEGER,
  
  device_type TEXT CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bobo_messages_conversation ON public.bobo_messages(conversation_id);
CREATE INDEX idx_bobo_messages_user ON public.bobo_messages(user_id);
CREATE INDEX idx_bobo_messages_role ON public.bobo_messages(role);
CREATE INDEX idx_bobo_messages_intent ON public.bobo_messages(detected_intent);
CREATE INDEX idx_bobo_messages_sentiment ON public.bobo_messages(sentiment);
CREATE INDEX idx_bobo_messages_date ON public.bobo_messages(created_at);

ALTER TABLE public.bobo_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own messages"
ON public.bobo_messages FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own messages"
ON public.bobo_messages FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own messages"
ON public.bobo_messages FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all messages"
ON public.bobo_messages FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- CUSTOMER INTELLIGENCE PROFILES
-- ============================================================================

CREATE TABLE public.customer_intelligence_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  
  total_conversations INTEGER DEFAULT 0,
  total_messages INTEGER DEFAULT 0,
  average_messages_per_conversation DECIMAL(5,2),
  last_conversation_at TIMESTAMPTZ,
  
  price_sensitivity_score DECIMAL(3,2),
  technical_sophistication_score DECIMAL(3,2),
  decision_speed_score DECIMAL(3,2),
  brand_preference_strength DECIMAL(3,2),
  
  preferred_vendors JSONB,
  preferred_product_categories JSONB,
  preferred_price_tier TEXT CHECK (preferred_price_tier IN ('budget', 'mid-range', 'premium', 'mixed')),
  typical_order_size_range JSONB,
  
  average_quote_value DECIMAL(12,2),
  average_time_to_decision_days INTEGER,
  conversion_rate DECIMAL(5,4),
  most_active_time_of_day TEXT,
  most_active_day_of_week TEXT,
  
  frequently_discussed_topics JSONB,
  pain_points JSONB,
  goals JSONB,
  
  competitors_mentioned JSONB,
  competitor_comparison_frequency INTEGER DEFAULT 0,
  
  average_satisfaction_rating DECIMAL(3,2),
  average_conversation_quality DECIMAL(3,2),
  total_quotes_generated INTEGER DEFAULT 0,
  total_purchases INTEGER DEFAULT 0,
  total_revenue DECIMAL(12,2) DEFAULT 0,
  
  is_ready_for_laptop_refresh BOOLEAN DEFAULT FALSE,
  is_ready_for_server_upgrade BOOLEAN DEFAULT FALSE,
  is_exploring_security_solutions BOOLEAN DEFAULT FALSE,
  is_planning_cloud_migration BOOLEAN DEFAULT FALSE,
  shows_expansion_signals BOOLEAN DEFAULT FALSE,
  
  profile_last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_customer_intelligence_user ON public.customer_intelligence_profiles(user_id);
CREATE INDEX idx_customer_intelligence_price_sensitivity ON public.customer_intelligence_profiles(price_sensitivity_score);
CREATE INDEX idx_customer_intelligence_conversion ON public.customer_intelligence_profiles(conversion_rate);

ALTER TABLE public.customer_intelligence_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
ON public.customer_intelligence_profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
ON public.customer_intelligence_profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "System can insert profiles"
ON public.customer_intelligence_profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.customer_intelligence_profiles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- PRODUCT INTERACTION TRACKING
-- ============================================================================

CREATE TABLE public.bobo_product_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  conversation_id UUID REFERENCES public.bobo_conversations(id) ON DELETE CASCADE NOT NULL,
  message_id UUID REFERENCES public.bobo_messages(id) ON DELETE CASCADE,
  
  product_name TEXT NOT NULL,
  product_category TEXT,
  product_vendor TEXT,
  product_sku TEXT,
  
  interaction_type TEXT CHECK (interaction_type IN (
    'mentioned_by_user', 'recommended_by_bobo', 'compared', 'quoted', 'purchased'
  )) NOT NULL,
  
  price_discussed DECIMAL(10,2),
  quantity_discussed INTEGER,
  was_positive_sentiment BOOLEAN,
  was_added_to_quote BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_product_interactions_user ON public.bobo_product_interactions(user_id);
CREATE INDEX idx_product_interactions_product ON public.bobo_product_interactions(product_name);
CREATE INDEX idx_product_interactions_vendor ON public.bobo_product_interactions(product_vendor);
CREATE INDEX idx_product_interactions_type ON public.bobo_product_interactions(interaction_type);

ALTER TABLE public.bobo_product_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own interactions"
ON public.bobo_product_interactions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own interactions"
ON public.bobo_product_interactions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all interactions"
ON public.bobo_product_interactions FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- MARKETING OPPORTUNITY SIGNALS
-- ============================================================================

CREATE TABLE public.marketing_opportunity_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  conversation_id UUID REFERENCES public.bobo_conversations(id) ON DELETE CASCADE,
  
  signal_type TEXT NOT NULL CHECK (signal_type IN (
    'laptop_refresh_opportunity', 'server_upgrade_opportunity',
    'security_solution_interest', 'cloud_migration_planning',
    'budget_season_discussion', 'competitor_dissatisfaction',
    'expansion_plans', 'technology_refresh_cycle',
    'compliance_requirement', 'performance_issues'
  )),
  
  signal_strength DECIMAL(3,2),
  signal_description TEXT,
  extracted_data JSONB,
  
  estimated_timeline TEXT,
  urgency_level TEXT CHECK (urgency_level IN ('low', 'medium', 'high', 'critical')),
  
  signal_status TEXT DEFAULT 'new' CHECK (signal_status IN (
    'new', 'reviewed', 'campaign_created', 'contacted',
    'qualified', 'converted', 'not_relevant', 'expired'
  )),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  
  campaign_created BOOLEAN DEFAULT FALSE,
  email_sent BOOLEAN DEFAULT FALSE,
  follow_up_scheduled BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_marketing_signals_user ON public.marketing_opportunity_signals(user_id);
CREATE INDEX idx_marketing_signals_type ON public.marketing_opportunity_signals(signal_type);
CREATE INDEX idx_marketing_signals_status ON public.marketing_opportunity_signals(signal_status);
CREATE INDEX idx_marketing_signals_urgency ON public.marketing_opportunity_signals(urgency_level);
CREATE INDEX idx_marketing_signals_date ON public.marketing_opportunity_signals(created_at);

ALTER TABLE public.marketing_opportunity_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage all signals"
ON public.marketing_opportunity_signals FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own signals"
ON public.marketing_opportunity_signals FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own signals"
ON public.marketing_opportunity_signals FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================

CREATE TRIGGER update_bobo_conversations_updated_at
BEFORE UPDATE ON public.bobo_conversations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- ENABLE REALTIME
-- ============================================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.bobo_conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bobo_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.marketing_opportunity_signals;