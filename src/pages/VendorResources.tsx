import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { Search, Filter, Grid3X3, List, FileText, Globe, Video, BookOpen, Loader2, Plus, Building2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { ResourceCard } from '@/components/ResourceCard';
import { ResourcePreviewModal } from '@/components/ResourcePreviewModal';
import { AddResourceModal } from '@/components/AddResourceModal';
import { PreSalesHelpButton } from '@/components/PreSalesHelpButton';
import { cn } from '@/lib/utils';

interface Vendor {
  id: string;
  vendor_name: string;
  vendor_slug: string;
  display_name: string;
  logo_url?: string;
  is_partner: boolean;
  partner_tier?: string;
  primary_category?: string;
}

interface Resource {
  id: string;
  resource_name: string;
  resource_slug: string;
  resource_type: string;
  file_url?: string;
  external_url?: string;
  file_type?: string;
  title: string;
  description?: string;
  product_names?: string[];
  product_categories?: string[];
  topics?: string[];
  view_count: number;
  download_count: number;
  is_featured: boolean;
  vendor?: {
    display_name: string;
    vendor_slug: string;
  };
}

const resourceTypes = [
  { value: 'all', label: 'All Types' },
  { value: 'datasheet', label: 'Datasheets' },
  { value: 'whitepaper', label: 'Whitepapers' },
  { value: 'product_brief', label: 'Product Briefs' },
  { value: 'technical_guide', label: 'Technical Guides' },
  { value: 'case_study', label: 'Case Studies' },
  { value: 'product_page', label: 'Product Pages' },
  { value: 'video', label: 'Videos' },
];

export default function VendorResources() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [featuredResources, setFeaturedResources] = useState<Resource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    loadVendors();
    loadResources();
    checkAdminStatus();
  }, []);

  useEffect(() => {
    loadResources();
  }, [selectedVendor, selectedType, searchQuery]);

  async function checkAdminStatus() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .eq('role', 'admin')
          .single();
        
        setIsAdmin(!!data);
      }
    } catch (error) {
      console.error('Error checking admin status:', error);
    }
  }

  async function loadVendors() {
    try {
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('is_active', true)
        .order('display_name');

      if (error) throw error;
      setVendors(data || []);
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  }

  async function loadResources() {
    setIsLoading(true);
    try {
      let query = supabase
        .from('vendor_resources')
        .select(`
          *,
          vendor:vendors(display_name, vendor_slug)
        `)
        .eq('is_active', true)
        .eq('is_public', true)
        .order('is_featured', { ascending: false })
        .order('view_count', { ascending: false });

      if (selectedVendor !== 'all') {
        query = query.eq('vendor_id', selectedVendor);
      }

      if (selectedType !== 'all') {
        query = query.eq('resource_type', selectedType);
      }

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      const allResources = data || [];
      setResources(allResources);
      setFeaturedResources(allResources.filter(r => r.is_featured));
    } catch (error) {
      console.error('Error loading resources:', error);
    } finally {
      setIsLoading(false);
    }
  }

  function handlePreview(resource: Resource) {
    setPreviewResource(resource);
  }

  function clearFilters() {
    setSearchQuery('');
    setSelectedVendor('all');
    setSelectedType('all');
  }

  const hasActiveFilters = searchQuery || selectedVendor !== 'all' || selectedType !== 'all';

  // Stats
  const stats = {
    totalResources: resources.length,
    totalVendors: vendors.length,
    totalViews: resources.reduce((sum, r) => sum + (r.view_count || 0), 0),
    totalDownloads: resources.reduce((sum, r) => sum + (r.download_count || 0), 0),
  };

  return (
    <>
      <Header />
      <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Vendor Resource Library</h1>
          <p className="text-muted-foreground mt-1">
            Access datasheets, whitepapers, and technical documentation from our vendor partners
          </p>
        </div>
      <div className="flex items-center gap-3">
        <PreSalesHelpButton 
          sourcePage="vendor_resources"
          wizardContext={{ currentView: 'resource_library' }}
        />
        {isAdmin && (
          <Button onClick={() => setIsAddModalOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Resource
          </Button>
        )}
      </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalResources}</p>
                <p className="text-xs text-muted-foreground">Resources</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Building2 className="w-5 h-5 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalVendors}</p>
                <p className="text-xs text-muted-foreground">Vendors</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent">
                <Globe className="w-5 h-5 text-accent-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalViews.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Total Views</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-muted">
                <BookOpen className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalDownloads.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Downloads</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search resources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={selectedVendor} onValueChange={setSelectedVendor}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="All Vendors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Vendors</SelectItem>
            {vendors.map((vendor) => (
              <SelectItem key={vendor.id} value={vendor.id}>
                {vendor.display_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            {resourceTypes.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
          <div className="flex items-center border rounded-lg overflow-hidden">
            <Button
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="icon"
              className="rounded-none h-9 w-9"
              onClick={() => setViewMode('grid')}
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              size="icon"
              className="rounded-none h-9 w-9"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Active Filters */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 mb-6">
          {searchQuery && (
            <Badge variant="secondary" className="gap-1">
              Search: "{searchQuery}"
              <button onClick={() => setSearchQuery('')} className="ml-1 hover:text-destructive">
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {selectedVendor !== 'all' && (
            <Badge variant="secondary" className="gap-1">
              Vendor: {vendors.find(v => v.id === selectedVendor)?.display_name}
              <button onClick={() => setSelectedVendor('all')} className="ml-1 hover:text-destructive">
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {selectedType !== 'all' && (
            <Badge variant="secondary" className="gap-1">
              Type: {resourceTypes.find(t => t.value === selectedType)?.label}
              <button onClick={() => setSelectedType('all')} className="ml-1 hover:text-destructive">
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
        </div>
      )}

      {/* Featured Resources */}
      {!hasActiveFilters && featuredResources.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span className="text-primary">★</span>
            Featured Resources
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredResources.slice(0, 3).map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                onPreview={handlePreview}
              />
            ))}
          </div>
        </div>
      )}

      {/* All Resources */}
      <div>
        <h2 className="text-xl font-semibold mb-4">
          {hasActiveFilters ? `Search Results (${resources.length})` : 'All Resources'}
        </h2>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : resources.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No resources found</h3>
              <p className="text-muted-foreground mb-4">
                {hasActiveFilters 
                  ? 'Try adjusting your filters or search terms'
                  : 'No vendor resources have been added yet'
                }
              </p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className={cn(
            viewMode === 'grid' 
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              : "flex flex-col gap-3"
          )}>
            {resources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                onPreview={handlePreview}
              />
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <ResourcePreviewModal
        resource={previewResource}
        isOpen={!!previewResource}
        onClose={() => setPreviewResource(null)}
        viewContext="resource_library"
      />

      {/* Add Resource Modal */}
      <AddResourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        vendors={vendors}
        onResourceAdded={loadResources}
      />
    </div>
    </>
  );
}
