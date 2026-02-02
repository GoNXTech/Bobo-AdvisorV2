-- ============================================================================
-- VENDORS TABLE - Master list of all technology vendors
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Vendor Information
  vendor_name TEXT NOT NULL UNIQUE,
  vendor_slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  
  -- Contact & Links
  website_url TEXT,
  support_url TEXT,
  partner_portal_url TEXT,
  logo_url TEXT,
  
  -- Categorization
  vendor_type TEXT[] DEFAULT ARRAY['hardware'],
  primary_category TEXT,
  
  -- Partnership Status
  is_partner BOOLEAN DEFAULT false,
  partner_tier TEXT,
  partner_since DATE,
  account_manager_name TEXT,
  account_manager_email TEXT,
  
  -- Business Data
  default_margin DECIMAL(5,2),
  deal_registration_available BOOLEAN DEFAULT false,
  distributor_partners TEXT[],
  
  -- Display Settings
  featured BOOLEAN DEFAULT false,
  display_order INTEGER DEFAULT 999,
  is_active BOOLEAN DEFAULT true,
  
  -- Metadata
  description TEXT,
  tags TEXT[],
  notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- VENDOR RESOURCES TABLE - All documents, datasheets, whitepapers, guides
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.vendor_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE,
  
  -- Resource Information
  resource_name TEXT NOT NULL,
  resource_slug TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN (
    'datasheet',
    'whitepaper',
    'product_brief',
    'technical_guide',
    'user_manual',
    'installation_guide',
    'comparison_sheet',
    'case_study',
    'video',
    'webinar',
    'website_link',
    'product_page'
  )),
  
  -- File/Link Details
  file_url TEXT,
  external_url TEXT,
  file_size_bytes BIGINT,
  file_type TEXT,
  thumbnail_url TEXT,
  
  -- Content Details
  title TEXT NOT NULL,
  description TEXT,
  summary TEXT,
  key_points TEXT[],
  
  -- Product Associations
  product_names TEXT[],
  product_categories TEXT[],
  product_skus TEXT[],
  
  -- Categorization
  audience TEXT[] DEFAULT ARRAY['general'],
  topics TEXT[],
  use_cases TEXT[],
  industries TEXT[],
  
  -- Metadata
  page_count INTEGER,
  publish_date DATE,
  version TEXT,
  language TEXT DEFAULT 'en',
  
  -- Access Control
  is_public BOOLEAN DEFAULT true,
  requires_registration BOOLEAN DEFAULT false,
  requires_partner_access BOOLEAN DEFAULT false,
  
  -- Engagement Tracking
  view_count INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  
  -- SEO & Search
  searchable_content TEXT,
  keywords TEXT[],
  
  -- Quality & Status
  quality_rating DECIMAL(2,1),
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 999,
  
  -- AI Processing
  ai_processed BOOLEAN DEFAULT false,
  ai_summary_generated BOOLEAN DEFAULT false,
  ai_keywords_extracted BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  uploaded_by UUID REFERENCES auth.users(id)
);

-- ============================================================================
-- RESOURCE VIEW TRACKING - Track when users view resources
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.resource_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID REFERENCES public.vendor_resources(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- View Context
  viewed_from TEXT,
  conversation_id UUID,
  quote_id UUID,
  
  -- Session Info
  session_id TEXT,
  device_type TEXT,
  
  -- Engagement
  time_spent_seconds INTEGER,
  pages_viewed INTEGER,
  completed_view BOOLEAN DEFAULT false,
  downloaded BOOLEAN DEFAULT false,
  
  -- Timestamps
  viewed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_vendors_slug ON public.vendors(vendor_slug);
CREATE INDEX IF NOT EXISTS idx_vendors_name ON public.vendors(vendor_name);
CREATE INDEX IF NOT EXISTS idx_vendors_featured ON public.vendors(featured, display_order);
CREATE INDEX IF NOT EXISTS idx_vendors_active ON public.vendors(is_active);

CREATE INDEX IF NOT EXISTS idx_vendor_resources_vendor ON public.vendor_resources(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_resources_type ON public.vendor_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_vendor_resources_active ON public.vendor_resources(is_active);
CREATE INDEX IF NOT EXISTS idx_vendor_resources_featured ON public.vendor_resources(is_featured, display_order);
CREATE INDEX IF NOT EXISTS idx_vendor_resources_products ON public.vendor_resources USING GIN(product_names);
CREATE INDEX IF NOT EXISTS idx_vendor_resources_topics ON public.vendor_resources USING GIN(topics);

CREATE INDEX IF NOT EXISTS idx_resource_views_resource ON public.resource_views(resource_id);
CREATE INDEX IF NOT EXISTS idx_resource_views_user ON public.resource_views(user_id);
CREATE INDEX IF NOT EXISTS idx_resource_views_date ON public.resource_views(viewed_at);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_views ENABLE ROW LEVEL SECURITY;

-- Vendors policies
CREATE POLICY "Vendors viewable by authenticated users"
ON public.vendors FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage vendors"
ON public.vendors FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Vendor Resources policies
CREATE POLICY "Public resources viewable by authenticated users"
ON public.vendor_resources FOR SELECT
TO authenticated
USING (is_active = true AND is_public = true);

CREATE POLICY "Admins can manage resources"
ON public.vendor_resources FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Resource Views policies
CREATE POLICY "Users can track own views"
ON public.resource_views FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own history"
ON public.resource_views FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all analytics"
ON public.resource_views FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Update view count when resource viewed
CREATE OR REPLACE FUNCTION public.increment_resource_views()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.vendor_resources
  SET 
    view_count = view_count + 1,
    last_viewed_at = NEW.viewed_at
  WHERE id = NEW.resource_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER resource_view_counter
AFTER INSERT ON public.resource_views
FOR EACH ROW
EXECUTE FUNCTION public.increment_resource_views();

-- Update download count
CREATE OR REPLACE FUNCTION public.increment_download_count()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.downloaded = true THEN
    UPDATE public.vendor_resources
    SET download_count = download_count + 1
    WHERE id = NEW.resource_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER resource_download_counter
AFTER INSERT ON public.resource_views
FOR EACH ROW
WHEN (NEW.downloaded = true)
EXECUTE FUNCTION public.increment_download_count();

-- Auto-update timestamps for vendors
CREATE TRIGGER vendors_updated_at
BEFORE UPDATE ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-update timestamps for vendor_resources
CREATE TRIGGER vendor_resources_updated_at
BEFORE UPDATE ON public.vendor_resources
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- SEED DATA - Sample vendors
-- ============================================================================

INSERT INTO public.vendors (vendor_name, vendor_slug, display_name, website_url, is_partner, partner_tier, is_active, featured, vendor_type, primary_category) VALUES
('Dell Technologies', 'dell', 'Dell', 'https://www.dell.com', true, 'gold', true, true, ARRAY['hardware'], 'Laptops'),
('HP Inc', 'hp', 'HP', 'https://www.hp.com', true, 'silver', true, true, ARRAY['hardware'], 'Laptops'),
('Lenovo', 'lenovo', 'Lenovo', 'https://www.lenovo.com', true, 'gold', true, true, ARRAY['hardware'], 'Laptops'),
('Cisco Systems', 'cisco', 'Cisco', 'https://www.cisco.com', true, 'platinum', true, false, ARRAY['networking', 'security'], 'Networking'),
('Microsoft', 'microsoft', 'Microsoft', 'https://www.microsoft.com', true, 'gold', true, true, ARRAY['software', 'cloud'], 'Software'),
('Logitech', 'logitech', 'Logitech', 'https://www.logitech.com', true, 'authorized', true, false, ARRAY['hardware'], 'Peripherals'),
('CrowdStrike', 'crowdstrike', 'CrowdStrike', 'https://www.crowdstrike.com', true, 'gold', true, false, ARRAY['security'], 'Endpoint Protection'),
('SentinelOne', 'sentinelone', 'SentinelOne', 'https://www.sentinelone.com', true, 'silver', true, false, ARRAY['security'], 'Endpoint Protection')
ON CONFLICT (vendor_name) DO NOTHING;

-- Seed sample resources
INSERT INTO public.vendor_resources (
  vendor_id,
  resource_name,
  resource_slug,
  resource_type,
  external_url,
  title,
  description,
  product_names,
  product_categories,
  topics,
  is_public,
  is_active,
  is_featured
) VALUES
(
  (SELECT id FROM public.vendors WHERE vendor_slug = 'dell'),
  'dell-latitude-5440-specs',
  'dell-latitude-5440-specs',
  'datasheet',
  'https://www.dell.com/en-us/shop/dell-laptops/latitude-5440-laptop/spd/latitude-14-5440-laptop',
  'Dell Latitude 5440 Technical Specifications',
  'Complete technical specifications and features for the Dell Latitude 5440 business laptop. Includes processor options, display specs, connectivity, and enterprise features.',
  ARRAY['Dell Latitude 5440'],
  ARRAY['Laptops'],
  ARRAY['laptops', 'business', 'productivity'],
  true,
  true,
  true
),
(
  (SELECT id FROM public.vendors WHERE vendor_slug = 'hp'),
  'hp-elitebook-840-specs',
  'hp-elitebook-840-specs',
  'datasheet',
  'https://www.hp.com/us-en/shop/pdp/hp-elitebook-840-g10-notebook-pc',
  'HP EliteBook 840 G10 Specifications',
  'Detailed specifications for the HP EliteBook 840 G10 premium business laptop with Intel vPro platform and enterprise security features.',
  ARRAY['HP EliteBook 840 G10'],
  ARRAY['Laptops'],
  ARRAY['laptops', 'business', 'security'],
  true,
  true,
  true
),
(
  (SELECT id FROM public.vendors WHERE vendor_slug = 'logitech'),
  'logitech-mx-master-3s',
  'logitech-mx-master-3s',
  'product_page',
  'https://www.logitech.com/en-us/products/mice/mx-master-3s.html',
  'Logitech MX Master 3S Product Page',
  'Product details and specifications for the Logitech MX Master 3S wireless mouse, featuring quiet clicks and 8K DPI tracking.',
  ARRAY['Logitech MX Master 3S'],
  ARRAY['Mice'],
  ARRAY['peripherals', 'productivity', 'ergonomics'],
  true,
  true,
  false
),
(
  (SELECT id FROM public.vendors WHERE vendor_slug = 'crowdstrike'),
  'crowdstrike-falcon-overview',
  'crowdstrike-falcon-overview',
  'whitepaper',
  'https://www.crowdstrike.com/platform/',
  'CrowdStrike Falcon Platform Overview',
  'Comprehensive overview of the CrowdStrike Falcon platform including EDR, threat intelligence, and managed threat hunting capabilities.',
  ARRAY['CrowdStrike Falcon Pro'],
  ARRAY['Endpoint Protection'],
  ARRAY['security', 'edr', 'threat-detection'],
  true,
  true,
  true
),
(
  (SELECT id FROM public.vendors WHERE vendor_slug = 'microsoft'),
  'microsoft-defender-business',
  'microsoft-defender-business',
  'technical_guide',
  'https://learn.microsoft.com/en-us/microsoft-365/security/defender-business/',
  'Microsoft Defender for Business Setup Guide',
  'Technical guide for deploying and configuring Microsoft Defender for Business in small and medium organizations.',
  ARRAY['Microsoft Defender for Business'],
  ARRAY['Endpoint Protection'],
  ARRAY['security', 'microsoft-365', 'endpoint-protection'],
  true,
  true,
  false
)
ON CONFLICT DO NOTHING;