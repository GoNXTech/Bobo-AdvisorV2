import { useState } from 'react';
import { FileText, Globe, Link, Loader2, Upload, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Vendor {
  id: string;
  display_name: string;
}

interface AddResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendors: Vendor[];
  onResourceAdded: () => void;
}

const resourceTypes = [
  { value: 'datasheet', label: 'Datasheet' },
  { value: 'whitepaper', label: 'Whitepaper' },
  { value: 'product_brief', label: 'Product Brief' },
  { value: 'technical_guide', label: 'Technical Guide' },
  { value: 'user_manual', label: 'User Manual' },
  { value: 'installation_guide', label: 'Installation Guide' },
  { value: 'comparison_sheet', label: 'Comparison Sheet' },
  { value: 'case_study', label: 'Case Study' },
  { value: 'video', label: 'Video' },
  { value: 'webinar', label: 'Webinar' },
  { value: 'website_link', label: 'Website Link' },
  { value: 'product_page', label: 'Product Page' },
];

export function AddResourceModal({ isOpen, onClose, vendors, onResourceAdded }: AddResourceModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    vendor_id: '',
    title: '',
    resource_type: '',
    external_url: '',
    description: '',
    product_names: '',
    topics: '',
    is_featured: false,
  });
  const { toast } = useToast();

  function resetForm() {
    setFormData({
      vendor_id: '',
      title: '',
      resource_type: '',
      external_url: '',
      description: '',
      product_names: '',
      topics: '',
      is_featured: false,
    });
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!formData.vendor_id || !formData.title || !formData.resource_type || !formData.external_url) {
      toast({
        title: 'Missing Required Fields',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const resourceSlug = formData.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const productNames = formData.product_names
        ? formData.product_names.split(',').map(p => p.trim()).filter(Boolean)
        : [];

      const topics = formData.topics
        ? formData.topics.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
        : [];

      const { error } = await supabase
        .from('vendor_resources')
        .insert({
          vendor_id: formData.vendor_id,
          resource_name: resourceSlug,
          resource_slug: resourceSlug,
          resource_type: formData.resource_type,
          title: formData.title,
          external_url: formData.external_url,
          description: formData.description || null,
          product_names: productNames.length > 0 ? productNames : null,
          topics: topics.length > 0 ? topics : null,
          is_featured: formData.is_featured,
          is_active: true,
          is_public: true,
          uploaded_by: user?.id,
        });

      if (error) throw error;

      toast({
        title: 'Resource Added',
        description: 'The vendor resource has been added successfully',
      });

      handleClose();
      onResourceAdded();
    } catch (error: any) {
      console.error('Error adding resource:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to add resource',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Add Vendor Resource
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Vendor */}
          <div className="space-y-2">
            <Label htmlFor="vendor">Vendor *</Label>
            <Select
              value={formData.vendor_id}
              onValueChange={(value) => setFormData({ ...formData, vendor_id: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select vendor" />
              </SelectTrigger>
              <SelectContent>
                {vendors.map((vendor) => (
                  <SelectItem key={vendor.id} value={vendor.id}>
                    {vendor.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Dell Latitude 5440 Technical Specifications"
            />
          </div>

          {/* Resource Type */}
          <div className="space-y-2">
            <Label htmlFor="type">Resource Type *</Label>
            <Select
              value={formData.resource_type}
              onValueChange={(value) => setFormData({ ...formData, resource_type: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {resourceTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* URL */}
          <div className="space-y-2">
            <Label htmlFor="url">Resource URL *</Label>
            <div className="relative">
              <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="url"
                type="url"
                value={formData.external_url}
                onChange={(e) => setFormData({ ...formData, external_url: e.target.value })}
                placeholder="https://..."
                className="pl-10"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of the resource..."
              rows={3}
            />
          </div>

          {/* Product Names */}
          <div className="space-y-2">
            <Label htmlFor="products">Related Products</Label>
            <Input
              id="products"
              value={formData.product_names}
              onChange={(e) => setFormData({ ...formData, product_names: e.target.value })}
              placeholder="Dell Latitude 5440, Dell Latitude 5450 (comma separated)"
            />
            <p className="text-xs text-muted-foreground">Separate multiple products with commas</p>
          </div>

          {/* Topics */}
          <div className="space-y-2">
            <Label htmlFor="topics">Topics / Tags</Label>
            <Input
              id="topics"
              value={formData.topics}
              onChange={(e) => setFormData({ ...formData, topics: e.target.value })}
              placeholder="laptops, business, productivity (comma separated)"
            />
            <p className="text-xs text-muted-foreground">Separate multiple topics with commas</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="featured"
              checked={formData.is_featured}
              onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
              className="rounded border-border"
            />
            <Label htmlFor="featured" className="text-sm font-normal cursor-pointer">
              Feature this resource (show prominently)
            </Label>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Resource'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddResourceModal;
