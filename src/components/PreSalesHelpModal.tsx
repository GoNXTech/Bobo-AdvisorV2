import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { Headphones, Upload, X, FileText, Image, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PreSalesHelpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wizardContext?: Record<string, unknown>;
  sourcePage?: string;
}

interface FormData {
  name: string;
  email: string;
  company: string;
  description: string;
  preferredContactMethod: 'email' | 'phone' | 'both';
  phone: string;
  bestTimeToReach: string;
  timezone: string;
}

const ACCEPTED_FILE_TYPES = ['.pdf', '.png', '.jpg', '.jpeg', '.txt', '.conf', '.docx'];
const MAX_TOTAL_SIZE = 10 * 1024 * 1024; // 10MB

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Central European (CET)' },
  { value: 'Asia/Tokyo', label: 'Japan (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

export const PreSalesHelpModal = ({ 
  open, 
  onOpenChange, 
  wizardContext,
  sourcePage = 'unknown'
}: PreSalesHelpModalProps) => {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    company: '',
    description: '',
    preferredContactMethod: 'email',
    phone: '',
    bestTimeToReach: '',
    timezone: 'America/New_York',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [requestNumber, setRequestNumber] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalFileSize = files.reduce((acc, file) => acc + file.size, 0);
  const isPhoneRequired = formData.preferredContactMethod === 'phone' || formData.preferredContactMethod === 'both';

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const validFiles = selectedFiles.filter(file => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      return ACCEPTED_FILE_TYPES.includes(ext);
    });

    const newTotalSize = totalFileSize + validFiles.reduce((acc, f) => acc + f.size, 0);
    if (newTotalSize > MAX_TOTAL_SIZE) {
      toast({
        title: "File size limit exceeded",
        description: "Total file size cannot exceed 10MB",
        variant: "destructive",
      });
      return;
    }

    setFiles(prev => [...prev, ...validFiles]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['png', 'jpg', 'jpeg'].includes(ext || '')) return <Image className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const uploadFiles = async (userId: string): Promise<string[]> => {
    const uploadedPaths: string[] = [];
    
    for (const file of files) {
      const filePath = `${userId}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage
        .from('presales-attachments')
        .upload(filePath, file);
      
      if (error) {
        console.error('File upload error:', error);
        throw new Error(`Failed to upload ${file.name}`);
      }
      
      uploadedPaths.push(filePath);
    }
    
    return uploadedPaths;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.company || !formData.description) {
      toast({
        title: "Missing required fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (isPhoneRequired && !formData.phone) {
      toast({
        title: "Phone number required",
        description: "Please provide a phone number for your selected contact method",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to submit a request",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Upload files if any
      let attachments: string[] = [];
      if (files.length > 0) {
        attachments = await uploadFiles(user.id);
      }

      // Create the request - cast to bypass strict typing for new columns
      const insertData = {
        user_id: user.id,
        name: formData.name.trim(),
        email: formData.email.trim(),
        company: formData.company.trim(),
        description: formData.description.trim(),
        phone: formData.phone.trim() || null,
        preferred_contact_method: formData.preferredContactMethod,
        best_time_to_reach: formData.bestTimeToReach || null,
        timezone: formData.timezone,
        wizard_context: wizardContext || null,
        attachments: attachments,
        source_page: sourcePage,
      };
      
      const { data, error } = await supabase
        .from('presales_requests')
        .insert(insertData as never)
        .select('request_number')
        .single();

      if (error) throw error;

      setRequestNumber(data.request_number);
      setIsSuccess(true);

      // Call edge function to send confirmation email
      try {
        await supabase.functions.invoke('presales-request-notification', {
          body: {
            requestNumber: data.request_number,
            name: formData.name,
            email: formData.email,
            company: formData.company,
            description: formData.description,
          }
        });
      } catch (emailError) {
        console.error('Failed to send notification email:', emailError);
        // Don't fail the whole request if email fails
      }

      toast({
        title: "Request submitted",
        description: "A pre-sales engineer will contact you within 4 business hours",
      });
    } catch (error) {
      console.error('Submit error:', error);
      toast({
        title: "Submission failed",
        description: "Please try again or contact support",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onOpenChange(false);
      // Reset form after closing
      setTimeout(() => {
        setIsSuccess(false);
        setFormData({
          name: '',
          email: '',
          company: '',
          description: '',
          preferredContactMethod: 'email',
          phone: '',
          bestTimeToReach: '',
          timezone: 'America/New_York',
        });
        setFiles([]);
        setRequestNumber('');
      }, 300);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {isSuccess ? (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-2xl">Request Submitted!</DialogTitle>
              <DialogDescription className="text-base">
                Thanks! A pre-sales engineer will reach out within <strong>4 business hours</strong>.
              </DialogDescription>
            </DialogHeader>
            <div className="bg-muted rounded-lg p-4 mt-4">
              <p className="text-sm text-muted-foreground">Your request number</p>
              <p className="text-lg font-mono font-semibold">{requestNumber}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              A confirmation email has been sent to <strong>{formData.email}</strong>
            </p>
            <Button onClick={handleClose} className="mt-4">
              Close
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Headphones className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <DialogTitle>Need Help? Ask a Pre-Sales Engineer</DialogTitle>
                  <DialogDescription>
                    Your progress will be saved automatically
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {wizardContext && (
              <div className="bg-muted/50 rounded-lg p-3 border border-border">
                <div className="flex items-center gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Current progress saved:</span>
                  <Badge variant="secondary">
                    {Object.keys(wizardContext).length} configuration items
                  </Badge>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              {/* Contact Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name <span className="text-destructive">*</span></Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Your name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Company <span className="text-destructive">*</span></Label>
                <Input
                  id="company"
                  value={formData.company}
                  onChange={(e) => handleInputChange('company', e.target.value)}
                  placeholder="Your company name"
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">
                  Describe your needs <span className="text-destructive">*</span>
                  <span className="text-muted-foreground ml-2 text-xs">
                    ({formData.description.length}/500)
                  </span>
                </Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value.slice(0, 500))}
                  placeholder="Tell us about your infrastructure requirements, current setup, or specific questions..."
                  className="min-h-[100px]"
                  maxLength={500}
                  required
                />
              </div>

              {/* File Upload */}
              <div className="space-y-2">
                <Label>Upload files (optional)</Label>
                <p className="text-xs text-muted-foreground">
                  Diagrams, current configs, requirements docs. Accepts: PDF, PNG, JPG, TXT, CONF, DOCX (Max 10MB total)
                </p>
                <div className="border-2 border-dashed border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPTED_FILE_TYPES.join(',')}
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="flex flex-col items-center gap-2 cursor-pointer"
                  >
                    <Upload className="h-8 w-8 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      Click to upload or drag and drop
                    </span>
                  </label>
                </div>
                
                {files.length > 0 && (
                  <div className="space-y-2 mt-2">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between bg-muted rounded-lg px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          {getFileIcon(file.name)}
                          <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({formatFileSize(file.size)})
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => removeFile(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground text-right">
                      Total: {formatFileSize(totalFileSize)} / 10 MB
                    </p>
                  </div>
                )}
              </div>

              {/* Contact Preferences */}
              <div className="space-y-3">
                <Label>Preferred contact method</Label>
                <RadioGroup
                  value={formData.preferredContactMethod}
                  onValueChange={(value) => handleInputChange('preferredContactMethod', value)}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="email" id="contact-email" />
                    <Label htmlFor="contact-email" className="font-normal cursor-pointer">Email</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="phone" id="contact-phone" />
                    <Label htmlFor="contact-phone" className="font-normal cursor-pointer">Phone</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="both" id="contact-both" />
                    <Label htmlFor="contact-both" className="font-normal cursor-pointer">Both</Label>
                  </div>
                </RadioGroup>
              </div>

              {isPhoneRequired && (
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone number <span className="text-destructive">*</span></Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    required={isPhoneRequired}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bestTime">Best time to reach you</Label>
                  <Select
                    value={formData.bestTimeToReach}
                    onValueChange={(value) => handleInputChange('bestTimeToReach', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning (9 AM - 12 PM)</SelectItem>
                      <SelectItem value="afternoon">Afternoon (12 PM - 5 PM)</SelectItem>
                      <SelectItem value="evening">Evening (5 PM - 8 PM)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={formData.timezone}
                    onValueChange={(value) => handleInputChange('timezone', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Request'
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
