import { FileText, Globe, Video, BookOpen, FileCheck, Eye, Download, ExternalLink, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Vendor {
  display_name: string;
  vendor_slug: string;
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
  vendor?: Vendor;
}

interface ResourceCardProps {
  resource: Resource;
  onPreview: (resource: Resource) => void;
  onOpenExternal?: (resource: Resource) => void;
}

const resourceTypeConfig: Record<string, { icon: React.ElementType; label: string; color: string }> = {
  datasheet: { icon: FileText, label: 'Datasheet', color: 'bg-primary/10 text-primary' },
  whitepaper: { icon: BookOpen, label: 'Whitepaper', color: 'bg-secondary text-secondary-foreground' },
  product_brief: { icon: FileCheck, label: 'Product Brief', color: 'bg-accent text-accent-foreground' },
  technical_guide: { icon: FileText, label: 'Technical Guide', color: 'bg-muted text-muted-foreground' },
  user_manual: { icon: BookOpen, label: 'User Manual', color: 'bg-muted text-muted-foreground' },
  installation_guide: { icon: FileCheck, label: 'Installation Guide', color: 'bg-accent text-accent-foreground' },
  comparison_sheet: { icon: FileText, label: 'Comparison', color: 'bg-primary/10 text-primary' },
  case_study: { icon: BookOpen, label: 'Case Study', color: 'bg-secondary text-secondary-foreground' },
  video: { icon: Video, label: 'Video', color: 'bg-destructive/10 text-destructive' },
  webinar: { icon: Video, label: 'Webinar', color: 'bg-accent text-accent-foreground' },
  website_link: { icon: Globe, label: 'Website', color: 'bg-primary/10 text-primary' },
  product_page: { icon: Globe, label: 'Product Page', color: 'bg-accent text-accent-foreground' },
};

export function ResourceCard({ resource, onPreview, onOpenExternal }: ResourceCardProps) {
  const typeConfig = resourceTypeConfig[resource.resource_type] || resourceTypeConfig.datasheet;
  const TypeIcon = typeConfig.icon;

  return (
    <Card className={cn(
      "group hover:shadow-lg transition-all duration-200 cursor-pointer overflow-hidden",
      resource.is_featured && "ring-2 ring-primary/20"
    )}>
      <CardContent className="p-0">
        {/* Header with type and vendor */}
        <div className="p-4 pb-3">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className={cn("p-2 rounded-lg", typeConfig.color)}>
              <TypeIcon className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2">
              {resource.is_featured && (
                <Badge variant="secondary" className="bg-accent text-accent-foreground gap-1">
                  <Star className="w-3 h-3 fill-current" />
                  Featured
                </Badge>
              )}
              <Badge variant="outline" className="text-xs">
                {typeConfig.label}
              </Badge>
            </div>
          </div>

          {/* Vendor */}
          {resource.vendor && (
            <p className="text-xs font-medium text-muted-foreground mb-1">
              {resource.vendor.display_name}
            </p>
          )}

          {/* Title */}
          <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {resource.title}
          </h3>

          {/* Description */}
          {resource.description && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
              {resource.description}
            </p>
          )}

          {/* Products */}
          {resource.product_names && resource.product_names.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {resource.product_names.slice(0, 2).map((product, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">
                  {product}
                </Badge>
              ))}
              {resource.product_names.length > 2 && (
                <Badge variant="secondary" className="text-xs">
                  +{resource.product_names.length - 2} more
                </Badge>
              )}
            </div>
          )}

          {/* Topics */}
          {resource.topics && resource.topics.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {resource.topics.slice(0, 3).map((topic, idx) => (
                <span key={idx} className="text-xs text-muted-foreground">
                  #{topic}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer with stats and actions */}
        <div className="px-4 py-3 border-t border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {resource.view_count}
            </span>
            <span className="flex items-center gap-1">
              <Download className="w-3.5 h-3.5" />
              {resource.download_count}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={(e) => {
                e.stopPropagation();
                onPreview(resource);
              }}
            >
              <Eye className="w-4 h-4 mr-1" />
              Preview
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation();
                const url = resource.external_url || resource.file_url;
                if (url) window.open(url, '_blank');
              }}
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ResourceCard;
