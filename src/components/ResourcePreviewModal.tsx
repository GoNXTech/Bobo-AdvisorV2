import { useState, useEffect, useRef } from 'react';
import { X, ExternalLink, Download, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, FileText, Globe, Loader2 } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface Resource {
  id: string;
  resource_name: string;
  resource_type: string;
  file_url?: string;
  external_url?: string;
  file_type?: string;
  title: string;
  description?: string;
  vendor_name?: string;
  vendor?: {
    display_name: string;
    vendor_slug: string;
  };
}

interface ResourcePreviewModalProps {
  resource: Resource | null;
  isOpen: boolean;
  onClose: () => void;
  viewContext?: 'quote_builder' | 'bobo_chat' | 'product_page' | 'resource_library' | 'direct';
}

export function ResourcePreviewModal({ resource, isOpen, onClose, viewContext = 'direct' }: ResourcePreviewModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(100);
  const viewStartTimeRef = useRef<number>(Date.now());
  const hasTrackedRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen && resource && !hasTrackedRef.current) {
      viewStartTimeRef.current = Date.now();
      hasTrackedRef.current = true;
      trackResourceView();
    }
    
    if (!isOpen) {
      hasTrackedRef.current = false;
      setIsLoading(true);
      setZoomLevel(100);
    }
  }, [isOpen, resource?.id]);

  async function trackResourceView() {
    if (!resource) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        await supabase
          .from('resource_views')
          .insert({
            resource_id: resource.id,
            user_id: user.id,
            viewed_from: viewContext,
            session_id: `session_${Date.now()}`,
            device_type: getDeviceType(),
            viewed_at: new Date().toISOString()
          });
      }
    } catch (error) {
      console.error('Error tracking resource view:', error);
    }
  }

  async function handleDownload() {
    if (!resource?.file_url && !resource?.external_url) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        await supabase
          .from('resource_views')
          .insert({
            resource_id: resource.id,
            user_id: user.id,
            viewed_from: viewContext,
            downloaded: true,
            viewed_at: new Date().toISOString()
          });
      }
    } catch (error) {
      console.error('Error tracking download:', error);
    }

    const url = resource.file_url || resource.external_url;
    if (url) {
      window.open(url, '_blank');
    }
  }

  function handleOpenInNewTab() {
    const url = resource?.external_url || resource?.file_url;
    if (url) {
      window.open(url, '_blank');
    }
  }

  function getDeviceType() {
    const width = window.innerWidth;
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
  }

  if (!resource) return null;

  const isPDF = resource.file_type === 'pdf' || resource.file_url?.endsWith('.pdf');
  const isWebsite = resource.resource_type === 'website_link' || 
                    resource.resource_type === 'product_page' || 
                    resource.resource_type === 'datasheet' ||
                    !!resource.external_url;
  const previewUrl = resource.file_url || resource.external_url;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-6xl w-[95vw] h-[90vh] p-0 gap-0 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={cn(
              "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
              isPDF ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
            )}>
              {isPDF ? <FileText className="w-5 h-5" /> : <Globe className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-foreground truncate">{resource.title}</h2>
              {(resource.vendor_name || resource.vendor?.display_name) && (
                <p className="text-sm text-muted-foreground">
                  {resource.vendor_name || resource.vendor?.display_name}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Zoom Controls (for PDFs) */}
            {isPDF && (
              <div className="flex items-center gap-1 px-2 py-1 bg-muted rounded-lg border border-border">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setZoomLevel(Math.max(50, zoomLevel - 10))}
                  disabled={zoomLevel <= 50}
                >
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <span className="text-xs font-medium min-w-[40px] text-center">{zoomLevel}%</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setZoomLevel(Math.min(200, zoomLevel + 10))}
                  disabled={zoomLevel >= 200}
                >
                  <ZoomIn className="w-4 h-4" />
                </Button>
              </div>
            )}

            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            
            <Button variant="outline" size="sm" onClick={handleOpenInNewTab}>
              <ExternalLink className="w-4 h-4 mr-2" />
              Open in New Tab
            </Button>
            
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 relative overflow-hidden bg-muted/20">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Loading {isPDF ? 'PDF' : 'content'}...
                </p>
              </div>
            </div>
          )}

          {previewUrl && (
            <iframe
              src={previewUrl}
              className="w-full h-full border-0"
              style={{ transform: isPDF ? `scale(${zoomLevel / 100})` : undefined, transformOrigin: 'top left' }}
              onLoad={() => setIsLoading(false)}
              title={resource.title}
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            />
          )}

          {!previewUrl && resource.description && (
            <div className="p-8 max-w-4xl mx-auto">
              <div className="prose prose-sm max-w-none">
                <p>{resource.description}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer with description */}
        {resource.description && previewUrl && (
          <div className="px-6 py-4 border-t border-border bg-muted/30 flex-shrink-0">
            <h4 className="text-sm font-medium text-foreground mb-1">About this resource</h4>
            <p className="text-sm text-muted-foreground line-clamp-2">{resource.description}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ResourcePreviewModal;
