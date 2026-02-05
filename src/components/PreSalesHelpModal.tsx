import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Headphones, X, CheckCircle2, Loader2, AlertCircle, FolderKanban, MessageSquare, FileText, Info } from 'lucide-react';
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
  projectId: string;
}

interface ProjectOption {
  id: string;
  name: string;
  status: string;
  description: string | null;
  updated_at: string;
  budget_allocated: number | null;
  conversation_count: number;
  quote_count: number;
}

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
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
    projectId: '',
  });
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectOption | null>(null);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [requestNumber, setRequestNumber] = useState<string>('');

  const isPhoneRequired = formData.preferredContactMethod === 'phone' || formData.preferredContactMethod === 'both';

  // Load user profile and projects when modal opens
  useEffect(() => {
    if (open) {
      loadUserProfile();
      loadUserProjects();
    }
  }, [open]);

  // Update selected project when projectId changes
  useEffect(() => {
    if (formData.projectId) {
      const project = projects.find(p => p.id === formData.projectId);
      setSelectedProject(project || null);
    } else {
      setSelectedProject(null);
    }
  }, [formData.projectId, projects]);

  const loadUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, company_name, email')
        .eq('id', user.id)
        .single();

      if (profile) {
        setFormData(prev => ({
          ...prev,
          name: profile.full_name || prev.name,
          email: profile.email || user.email || prev.email,
          company: profile.company_name || prev.company,
        }));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadUserProjects = async () => {
    setIsLoadingProjects(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch projects
      const { data: projectsData, error } = await supabase
        .from('projects')
        .select('id, name, status, description, updated_at, budget_allocated')
        .eq('user_id', user.id)
        .in('status', ['planning', 'in_progress', 'pending_approval', 'approved', 'procuring'])
        .order('updated_at', { ascending: false });

      if (error) throw error;

      // Fetch counts for each project
      const projectsWithCounts = await Promise.all(
        (projectsData || []).map(async (project) => {
          const [convResult, quoteResult] = await Promise.all([
            supabase
              .from('conversations')
              .select('id', { count: 'exact', head: true })
              .eq('project_id', project.id),
            supabase
              .from('quotes')
              .select('id', { count: 'exact', head: true })
              .eq('project_id', project.id),
          ]);

          return {
            ...project,
            conversation_count: convResult.count || 0,
            quote_count: quoteResult.count || 0,
          };
        })
      );

      setProjects(projectsWithCounts);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      planning: 'bg-blue-500',
      in_progress: 'bg-yellow-500',
      pending_approval: 'bg-orange-500',
      approved: 'bg-green-500',
      procuring: 'bg-purple-500',
    };
    return colors[status] || 'bg-muted';
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Updated today';
    if (diffDays === 1) return 'Updated 1 day ago';
    if (diffDays < 7) return `Updated ${diffDays} days ago`;
    return `Updated ${date.toLocaleDateString()}`;
  };

  const calculateProgress = (project: ProjectOption): number => {
    // Simple progress calculation based on status and activity
    const statusProgress: Record<string, number> = {
      planning: 20,
      in_progress: 50,
      pending_approval: 70,
      approved: 85,
      procuring: 95,
    };
    const baseProgress = statusProgress[project.status] || 10;
    const activityBonus = Math.min((project.conversation_count + project.quote_count) * 5, 15);
    return Math.min(baseProgress + activityBonus, 100);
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

      // Calculate estimated deal value from project
      const estimatedValue = selectedProject?.budget_allocated || 0;

      // Create the request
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
        project_id: formData.projectId || null,
        source_page: sourcePage,
        estimated_deal_value: estimatedValue,
        priority: estimatedValue > 50000 ? 'high' : 'normal',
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
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
          projectId: '',
        });
        setSelectedProject(null);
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
            {selectedProject && (
              <div className="flex items-center justify-center gap-2 bg-primary/5 rounded-lg p-3 border border-primary/20">
                <FolderKanban className="h-4 w-4 text-primary" />
                <span className="text-sm">
                  Linked to project: <strong>{selectedProject.name}</strong>
                </span>
              </div>
            )}
            <div className="bg-muted rounded-lg p-4 mt-4">
              <p className="text-sm text-muted-foreground">Your request number</p>
              <p className="text-lg font-mono font-semibold">{requestNumber}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              A confirmation email has been sent to <strong>{formData.email}</strong>
            </p>
            <Button onClick={handleClose} className="mt-4">
              Continue Working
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

              {/* Project Selection - REPLACES FILE UPLOAD */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="flex items-center gap-2">
                    <FolderKanban className="h-4 w-4" />
                    Related Project (optional)
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Link this request to an existing project to provide context
                  </p>
                </div>
                
                <Select
                  value={formData.projectId || "none"}
                  onValueChange={(value) => handleInputChange('projectId', value === "none" ? "" : value)}
                  disabled={isLoadingProjects}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingProjects ? "Loading projects..." : "Select a project..."} />
                  </SelectTrigger>
                <SelectContent>
                    <SelectItem value="none">No project</SelectItem>
                    {projects.map(project => (
                      <SelectItem key={project.id} value={project.id}>
                        <div className="flex items-center gap-2">
                          <span>{project.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {project.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Selected Project Preview */}
                {selectedProject && (
                  <div className="bg-muted/50 rounded-lg p-4 border border-border space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FolderKanban className="h-4 w-4 text-primary" />
                        <span className="font-semibold">{selectedProject.name}</span>
                      </div>
                      <Badge className={`${getStatusColor(selectedProject.status)} text-white text-xs`}>
                        {selectedProject.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {formatTimeAgo(selectedProject.updated_at)} • {selectedProject.conversation_count} conversations • {selectedProject.quote_count} quotes
                    </p>

                    {selectedProject.budget_allocated && (
                      <div className="flex justify-between items-center bg-background rounded-md p-2">
                        <span className="text-sm text-muted-foreground">Budget Allocated:</span>
                        <span className="font-semibold text-primary">
                          ${selectedProject.budget_allocated.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium text-primary">{calculateProgress(selectedProject)}%</span>
                      </div>
                      <Progress value={calculateProgress(selectedProject)} className="h-2" />
                    </div>

                    <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 border border-amber-200 dark:border-amber-800">
                      <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                      <span className="text-xs text-amber-700 dark:text-amber-300">
                        The engineer will see all conversations, quotes, and progress for this project
                      </span>
                    </div>
                  </div>
                )}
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