-- ============================================================================
-- DROP EXISTING OBJECTS THAT WILL BE REPLACED
-- ============================================================================

DROP TABLE IF EXISTS public.deal_registrations CASCADE;
DROP TABLE IF EXISTS public.distributor_partners CASCADE;
DROP TABLE IF EXISTS public.vendor_partners CASCADE;
DROP TABLE IF EXISTS public.pricing_cache CASCADE;
DROP TABLE IF EXISTS public.api_request_log CASCADE;
DROP TABLE IF EXISTS public.rebate_tracking CASCADE;

-- ============================================================================
-- DISTRIBUTOR PARTNERS TABLE
-- ============================================================================

CREATE TABLE public.distributor_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  distributor_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  api_base_url TEXT NOT NULL,
  api_version TEXT,
  api_auth_type TEXT NOT NULL CHECK (api_auth_type IN ('oauth2', 'api_key', 'basic_auth')),
  api_credentials JSONB,
  supports_pricing BOOLEAN DEFAULT true,
  supports_inventory BOOLEAN DEFAULT true,
  supports_ordering BOOLEAN DEFAULT true,
  supports_deal_registration BOOLEAN DEFAULT false,
  supports_tracking BOOLEAN DEFAULT true,
  rate_limit_requests_per_hour INTEGER DEFAULT 1000,
  rate_limit_requests_per_day INTEGER DEFAULT 10000,
  is_active BOOLEAN DEFAULT true,
  is_primary BOOLEAN DEFAULT false,
  last_sync_at TIMESTAMPTZ,
  vendor_partners TEXT[],
  service_regions TEXT[],
  specializations TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- VENDOR PARTNERS TABLE
-- ============================================================================

CREATE TABLE public.vendor_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  vendor_code TEXT,
  is_partner BOOLEAN DEFAULT false,
  partner_tier TEXT CHECK (partner_tier IN ('authorized', 'silver', 'gold', 'platinum')),
  partner_since DATE,
  requires_deal_registration BOOLEAN DEFAULT false,
  deal_reg_portal_url TEXT,
  deal_reg_api_available BOOLEAN DEFAULT false,
  deal_reg_approval_sla_hours INTEGER DEFAULT 48,
  standard_margin_percentage DECIMAL(5,2),
  volume_discount_tiers JSONB,
  special_pricing_available BOOLEAN DEFAULT false,
  rebate_programs JSONB,
  mdf_available BOOLEAN DEFAULT false,
  mdf_percentage DECIMAL(5,2),
  product_categories TEXT[],
  primary_distributor TEXT,
  account_manager_name TEXT,
  account_manager_email TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- DEAL REGISTRATIONS TABLE
-- ============================================================================

CREATE TABLE public.deal_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_reg_number TEXT UNIQUE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  vendor_name TEXT,
  distributor_name TEXT,
  deal_number TEXT,
  vendor TEXT,
  arrow_reference TEXT,
  vendor_reference TEXT,
  customer_name TEXT,
  customer_company TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  end_customer_name TEXT,
  opportunity_value DECIMAL(12,2),
  close_date DATE,
  products JSONB,
  project_description TEXT,
  competitor_info TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN (
    'draft', 'submitted', 'pending', 'pending_approval', 
    'approved', 'rejected', 'expired', 'withdrawn'
  )),
  submitted_at TIMESTAMPTZ,
  submission_date TIMESTAMPTZ,
  submitted_by UUID,
  submission_method TEXT,
  approved_at TIMESTAMPTZ,
  approval_date TIMESTAMPTZ,
  approval_expected_date TIMESTAMPTZ,
  approved_by_vendor_rep TEXT,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  expires_at TIMESTAMPTZ,
  special_pricing_granted BOOLEAN DEFAULT false,
  protected_margin DECIMAL(5,2),
  protected_discount_percentage DECIMAL(5,2),
  protected_price_valid_until DATE,
  rebate_percentage DECIMAL(5,2),
  vendor_notes TEXT,
  metadata JSONB,
  agent_id UUID,
  auto_submitted BOOLEAN DEFAULT false,
  retry_count INTEGER DEFAULT 0,
  last_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- PRICING CACHE TABLE
-- ============================================================================

CREATE TABLE public.pricing_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_sku TEXT NOT NULL,
  vendor_name TEXT,
  distributor_name TEXT NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  distributor_cost DECIMAL(12,2),
  msrp DECIMAL(12,2),
  available_quantity INTEGER,
  in_stock BOOLEAN DEFAULT false,
  volume_discounts JSONB,
  promotional_pricing JSONB,
  product_name TEXT,
  product_description TEXT,
  manufacturer_part_number TEXT,
  upc_code TEXT,
  cached_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  last_verified_at TIMESTAMPTZ,
  lead_time_days INTEGER,
  shipping_weight DECIMAL(8,2),
  category TEXT,
  UNIQUE(product_sku, distributor_name)
);

-- ============================================================================
-- API REQUEST LOG TABLE
-- ============================================================================

CREATE TABLE public.api_request_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  distributor_name TEXT,
  endpoint TEXT NOT NULL,
  http_method TEXT NOT NULL,
  request_payload JSONB,
  response_status INTEGER,
  response_body JSONB,
  response_time_ms INTEGER,
  error_occurred BOOLEAN DEFAULT false,
  error_message TEXT,
  error_code TEXT,
  initiated_by TEXT,
  request_purpose TEXT,
  related_quote_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- REBATE TRACKING TABLE
-- ============================================================================

CREATE TABLE public.rebate_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID REFERENCES public.quotes(id),
  user_id UUID NOT NULL,
  vendor_name TEXT,
  distributor_name TEXT,
  rebate_type TEXT CHECK (rebate_type IN ('volume', 'promotional', 'mdf', 'spiff')),
  rebate_percentage DECIMAL(5,2),
  rebate_amount DECIMAL(12,2),
  qualified_at TIMESTAMPTZ,
  qualification_criteria JSONB,
  expected_payment_date DATE,
  paid_at TIMESTAMPTZ,
  payment_amount DECIMAL(12,2),
  payment_reference TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'qualified', 'submitted', 'approved', 'paid', 'denied'
  )),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_dist_partners_active ON public.distributor_partners(is_active);
CREATE INDEX idx_dist_partners_name ON public.distributor_partners(distributor_name);
CREATE INDEX idx_vend_partners_active ON public.vendor_partners(is_active, is_partner);
CREATE INDEX idx_vend_partners_name ON public.vendor_partners(vendor_name);
CREATE INDEX idx_deal_regs_quote ON public.deal_registrations(quote_id);
CREATE INDEX idx_deal_regs_status ON public.deal_registrations(status);
CREATE INDEX idx_deal_regs_vendor ON public.deal_registrations(vendor_name);
CREATE INDEX idx_deal_regs_user ON public.deal_registrations(user_id);
CREATE INDEX idx_pricing_sku ON public.pricing_cache(product_sku);
CREATE INDEX idx_pricing_expires ON public.pricing_cache(expires_at);
CREATE INDEX idx_pricing_vendor ON public.pricing_cache(vendor_name);
CREATE INDEX idx_api_log_dist ON public.api_request_log(distributor_name, created_at DESC);
CREATE INDEX idx_api_log_errors ON public.api_request_log(error_occurred) WHERE error_occurred = true;
CREATE INDEX idx_rebates_quote ON public.rebate_tracking(quote_id);
CREATE INDEX idx_rebates_status ON public.rebate_tracking(status);
CREATE INDEX idx_rebates_user ON public.rebate_tracking(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.distributor_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_request_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rebate_tracking ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view active distributors" ON public.distributor_partners FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "Admins manage distributors" ON public.distributor_partners FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users view active vendors" ON public.vendor_partners FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "Admins manage vendors" ON public.vendor_partners FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users view own deal regs" ON public.deal_registrations FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users create deal regs" ON public.deal_registrations FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own deal regs" ON public.deal_registrations FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users delete own deal regs" ON public.deal_registrations FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users view pricing" ON public.pricing_cache FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage pricing" ON public.pricing_cache FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins view api logs" ON public.api_request_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Insert api logs" ON public.api_request_log FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Users view own rebates" ON public.rebate_tracking FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users manage own rebates" ON public.rebate_tracking FOR ALL TO authenticated USING (user_id = auth.uid());

-- ============================================================================
-- SEED DATA
-- ============================================================================

INSERT INTO public.distributor_partners (distributor_name, display_name, api_base_url, api_auth_type, supports_deal_registration, vendor_partners, specializations, service_regions) VALUES
('ingram_micro', 'Ingram Micro', 'https://api.ingrammicro.com/v6', 'oauth2', true, ARRAY['Dell', 'HP', 'Lenovo', 'Cisco', 'Microsoft'], ARRAY['hardware', 'software', 'cloud'], ARRAY['US', 'CA', 'MX']),
('td_synnex', 'TD SYNNEX', 'https://api.tdsynnex.com/v1', 'oauth2', true, ARRAY['Dell', 'HP', 'Microsoft', 'VMware', 'Cisco'], ARRAY['hardware', 'software', 'cloud', 'security'], ARRAY['US', 'CA']),
('arrow', 'Arrow Electronics', 'https://api.arrow.com/rest/v2', 'api_key', true, ARRAY['Dell', 'HPE', 'Cisco', 'Palo Alto', 'Fortinet'], ARRAY['enterprise', 'security', 'networking'], ARRAY['US', 'EMEA', 'APAC']),
('carahsoft', 'Carahsoft', 'https://api.carahsoft.com/v1', 'api_key', true, ARRAY['AWS', 'Microsoft', 'Palo Alto', 'CrowdStrike'], ARRAY['government', 'cloud', 'security'], ARRAY['US']);

INSERT INTO public.vendor_partners (vendor_name, display_name, is_partner, partner_tier, requires_deal_registration, product_categories, primary_distributor, standard_margin_percentage) VALUES
('dell', 'Dell Technologies', true, 'gold', true, ARRAY['laptops', 'servers', 'storage', 'networking'], 'td_synnex', 8.00),
('hp', 'HP Inc.', true, 'gold', true, ARRAY['laptops', 'desktops', 'printers', 'displays'], 'ingram_micro', 7.50),
('lenovo', 'Lenovo', true, 'silver', true, ARRAY['laptops', 'desktops', 'servers', 'tablets'], 'ingram_micro', 7.00),
('cisco', 'Cisco Systems', true, 'platinum', true, ARRAY['networking', 'security', 'collaboration', 'data_center'], 'arrow', 12.00),
('microsoft', 'Microsoft', true, 'gold', false, ARRAY['software', 'cloud', 'productivity', 'security'], 'td_synnex', 15.00),
('apple', 'Apple', true, 'authorized', false, ARRAY['laptops', 'desktops', 'tablets', 'phones'], 'ingram_micro', 5.00),
('palo_alto', 'Palo Alto Networks', true, 'gold', true, ARRAY['security', 'networking', 'cloud'], 'arrow', 18.00),
('crowdstrike', 'CrowdStrike', true, 'silver', true, ARRAY['security', 'endpoint'], 'carahsoft', 20.00);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_distributor_partners_ts BEFORE UPDATE ON public.distributor_partners FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_vendor_partners_ts BEFORE UPDATE ON public.vendor_partners FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_deal_registrations_ts BEFORE UPDATE ON public.deal_registrations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_rebate_tracking_ts BEFORE UPDATE ON public.rebate_tracking FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();