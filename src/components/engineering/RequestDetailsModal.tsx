import { useState, useEffect } from 'react';
import { Clock, FileText, User, FolderKanban, MessageSquare, Receipt, Phone, Mail, Loader2, ExternalLink, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

interface PresalesRequest {
  id: string;
  request_number: string;
  name: string;
  email: string;
  company: string;
  phone?: string;
  description: string;
  preferred_contact_method: string;
  best_time_to_reach?: string;
  timezone?: string;
  status: string;
  priority: string;
  assigned_to?: string;
  source_page?: string;
  wizard_context?: unknown;
  attachments?: unknown;
  first_response_at?: string;
  created_at: string;
  project_id?: string;
  estimated_deal_value?: number;
}

interface Activity {
  id: string;
  activity_type: string;
  description: string;
  performed_by?: string;
  created_at: string;
}

interface ProjectDetails {
  id: string;
  name: string;
  status: string;
  description: string | null;
  budget_allocated: number | null;
  target_date: string | null;
  updated_at: string;
  conversations: Array<{
    id: string;
    conversation_title: string | null;
    conversation_type: string | null;
    total_messages: number | null;
    created_at: string;
  }>;
  quotes: Array<{
    id: string;
    quote_number: string;
    total_amount: number;
    status: string;
  }>;
}

interface RequestDetailsModalProps {
  request: PresalesRequest;
  onClose: () => void;
  onUpdate: () => void;
}

export function RequestDetailsModal({ request, onClose, onUpdate }: RequestDetailsModalProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [notes, setNotes] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [status, setStatus] = useState(request.status);
  const [projectDetails, setProjectDetails] = useState<ProjectDetails | null>(null);
  const [isLoadingProject, setIsLoadingProject] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadActivities();
    if (request.project_id) {
      loadProjectDetails(request.project_id);
    }
  }, [request.id, request.project_id]);

  async function loadActivities() {
    try {
      const { data, error } = await supabase
        .from('presales_request_activities')
        .select('*')
        .eq('request_id', request.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error loading activities:', error);
    }
  }

  async function loadProjectDetails(projectId: string) {
    setIsLoadingProject(true);
    try {
      // Fetch project
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('id, name, status, description, budget_allocated, target_date, updated_at')
        .eq('id', projectId)
        .single();

      if (projectError) throw projectError;

      // Fetch conversations for this project
      const { data: conversations } = await supabase
        .from('conversations')
        .select('id, project_id, created_at, updated_at')
        .eq('project_id', projectId)
        .order('updated_at', { ascending: false })
        .limit(5);

      // Fetch quotes for this project
      const { data: quotes } = await supabase
        .from('quotes')
        .select('id, quote_number, total_amount, status')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(5);

      setProjectDetails({
        ...project,
        conversations: (conversations || []).map(c => ({
          id: c.id,
          conversation_title: null,
          conversation_type: null,
          total_messages: null,
          created_at: c.created_at || '',
        })),
        quotes: quotes || [],
      });
    } catch (error) {
      console.error('Error loading project details:', error);
    } finally {
      setIsLoadingProject(false);
    }
  }

  async function handleStatusChange(newStatus: string) {
    try {
      const updateData: Record<string, unknown> = { status: newStatus };
      
      if (newStatus === 'contacted' && !request.first_response_at) {
        updateData.first_response_at = new Date().toISOString();
        updateData.response_time_minutes = Math.floor(
          (new Date().getTime() - new Date(request.created_at).getTime()) / (1000 * 60)
        );
      }

      if (newStatus === 'resolved') {
        updateData.resolved_at = new Date().toISOString();
      }

      await supabase
        .from('presales_requests')
        .update(updateData)
        .eq('id', request.id);

      const { data: { user } } = await supabase.auth.getUser();
      await supabase
        .from('presales_request_activities')
        .insert({
          request_id: request.id,
          activity_type: 'status_changed',
          description: `Status changed to ${newStatus}`,
          performed_by: user?.id
        });

      setStatus(newStatus);
      await loadActivities();
      onUpdate();

      toast({
        title: 'Status Updated',
        description: `Request status changed to ${newStatus}`,
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update status',
        variant: 'destructive'
      });
    }
  }

  async function handleAddNote() {
    if (!notes.trim()) return;

    setIsAddingNote(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase
        .from('presales_request_activities')
        .insert({
          request_id: request.id,
          activity_type: 'note_added',
          description: notes,
          performed_by: user?.id
        });

      setNotes('');
      await loadActivities();

      toast({
        title: 'Note Added',
        description: 'Your note has been saved',
      });
    } catch (error) {
      console.error('Error adding note:', error);
      toast({
        title: 'Error',
        description: 'Failed to add note',
        variant: 'destructive'
      });
    } finally {
      setIsAddingNote(false);
    }
  }

  function getActivityIcon(type: string) {
    switch (type) {
      case 'assigned':
        return <User className="w-4 h-4" />;
      case 'status_changed':
        return <Clock className="w-4 h-4" />;
      case 'note_added':
        return <FileText className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  }

  function getStatusColor(status: string) {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500',
      assigned: 'bg-blue-500',
      contacted: 'bg-purple-500',
      in_progress: 'bg-indigo-500',
      resolved: 'bg-green-500',
      closed: 'bg-muted',
    };
    return colors[status] || 'bg-muted';
  }

  function getProjectStatusColor(status: string) {
    const colors: Record<string, string> = {
      planning: 'bg-blue-500',
      in_progress: 'bg-yellow-500',
      pending_approval: 'bg-orange-500',
      approved: 'bg-green-500',
      procuring: 'bg-purple-500',
      completed: 'bg-emerald-500',
    };
    return colors[status] || 'bg-muted';
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-3">
                {request.company}
                <Badge className={`${getStatusColor(status)} text-white ml-2`}>
                  {status}
                </Badge>
                {request.priority === 'high' && (
                  <Badge variant="destructive">High Priority</Badge>
                )}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                #{request.request_number} • {new Date(request.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-6">
            {/* Customer Information */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <User className="h-4 w-4" />
                Customer Information
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm bg-muted/50 rounded-lg p-4">
                <div>
                  <span className="text-muted-foreground">Name:</span>
                  <span className="ml-2 font-medium">{request.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span>
                  <span className="ml-2 font-medium">{request.email}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Company:</span>
                  <span className="ml-2 font-medium">{request.company}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Phone:</span>
                  <span className="ml-2 font-medium">{request.phone || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Contact Method:</span>
                  <span className="ml-2 font-medium capitalize">{request.preferred_contact_method}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Best Time:</span>
                  <span className="ml-2 font-medium">
                    {request.best_time_to_reach || 'Any time'}
                    {request.timezone && ` (${request.timezone})`}
                  </span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Customer Needs */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Customer Needs
              </h3>
              <div className="p-4 bg-muted/50 rounded-lg text-sm whitespace-pre-wrap">
                {request.description}
              </div>
              {request.estimated_deal_value && request.estimated_deal_value > 0 && (
                <div className="mt-3 flex items-center gap-2 bg-green-50 dark:bg-green-950/30 rounded-lg p-3 border border-green-200 dark:border-green-800">
                  <span className="text-green-700 dark:text-green-300 font-medium">
                    💰 Estimated Deal Value: ${request.estimated_deal_value.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {/* Linked Project Context */}
            {request.project_id && (
              <>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <FolderKanban className="h-4 w-4" />
                    Linked Project
                  </h3>
                  
                  {isLoadingProject ? (
                    <div className="flex items-center justify-center p-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : projectDetails ? (
                    <div className="bg-primary/5 rounded-lg p-4 border border-primary/20 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FolderKanban className="h-5 w-5 text-primary" />
                          <span className="font-semibold text-lg">{projectDetails.name}</span>
                        </div>
                        <Badge className={`${getProjectStatusColor(projectDetails.status)} text-white`}>
                          {projectDetails.status.replace('_', ' ')}
                        </Badge>
                      </div>

                      {projectDetails.description && (
                        <p className="text-sm text-muted-foreground">{projectDetails.description}</p>
                      )}

                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-background rounded-md p-3">
                          <p className="text-xs text-muted-foreground">Budget</p>
                          <p className="font-semibold text-primary">
                            {projectDetails.budget_allocated 
                              ? `$${projectDetails.budget_allocated.toLocaleString()}`
                              : 'Not set'}
                          </p>
                        </div>
                        <div className="bg-background rounded-md p-3">
                          <p className="text-xs text-muted-foreground">Target Date</p>
                          <p className="font-semibold">
                            {projectDetails.target_date 
                              ? new Date(projectDetails.target_date).toLocaleDateString()
                              : 'Not set'}
                          </p>
                        </div>
                        <div className="bg-background rounded-md p-3">
                          <p className="text-xs text-muted-foreground">Last Updated</p>
                          <p className="font-semibold">
                            {new Date(projectDetails.updated_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {/* Recent Conversations */}
                      {projectDetails.conversations.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium flex items-center gap-2">
                            <MessageSquare className="h-4 w-4" />
                            Conversations ({projectDetails.conversations.length})
                          </h4>
                          <div className="space-y-2">
                            {projectDetails.conversations.slice(0, 3).map(conv => (
                              <div key={conv.id} className="bg-background rounded-md p-2 flex items-center justify-between text-sm">
                                <span className="font-medium">
                                  {conv.conversation_title || 'Conversation'}
                                </span>
                                <span className="text-muted-foreground text-xs">
                                  {new Date(conv.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Related Quotes */}
                      {projectDetails.quotes.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium flex items-center gap-2">
                            <Receipt className="h-4 w-4" />
                            Related Quotes ({projectDetails.quotes.length})
                          </h4>
                          <div className="space-y-2">
                            {projectDetails.quotes.slice(0, 3).map(quote => (
                              <div key={quote.id} className="bg-background rounded-md p-2 flex items-center justify-between text-sm">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{quote.quote_number}</span>
                                  <Badge variant="outline" className="text-xs">
                                    {quote.status}
                                  </Badge>
                                </div>
                                <span className="font-semibold text-primary">
                                  ${quote.total_amount.toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 border border-amber-200 dark:border-amber-800">
                        <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                        <span className="text-xs text-amber-700 dark:text-amber-300">
                          This customer linked their request to this project for context
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">Project details not available</p>
                  )}
                </div>
              </>
            )}

            {/* Wizard Progress */}
            {request.wizard_context && typeof request.wizard_context === 'object' && Object.keys(request.wizard_context as object).length > 0 && (
              <>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-3">Wizard Context (Saved Progress)</h3>
                  <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto">
                    {JSON.stringify(request.wizard_context, null, 2)}
                  </pre>
                </div>
              </>
            )}

            <Separator />

            {/* Status Management */}
            <div>
              <h3 className="font-semibold mb-3">Manage Request</h3>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <span className="text-sm text-muted-foreground mb-1 block">Update Status:</span>
                  <Select value={status} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">New</SelectItem>
                      <SelectItem value="assigned">Assigned</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  {request.phone && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`tel:${request.phone}`}>
                        <Phone className="h-4 w-4 mr-2" />
                        Call
                      </a>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${request.email}`}>
                      <Mail className="h-4 w-4 mr-2" />
                      Email
                    </a>
                  </Button>
                </div>
              </div>
            </div>

            <Separator />

            {/* Activity Log */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Activity Log
              </h3>
              
              <div className="mb-4">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add internal note..."
                  className="mb-2"
                  rows={2}
                />
                <Button 
                  onClick={handleAddNote}
                  disabled={isAddingNote || !notes.trim()}
                  size="sm"
                >
                  {isAddingNote ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Adding...
                    </>
                  ) : (
                    'Add Note'
                  )}
                </Button>
              </div>

              <div className="space-y-3">
                {activities.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No activity yet
                  </p>
                ) : (
                  activities.map(activity => (
                    <div key={activity.id} className="flex gap-3 text-sm">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        {getActivityIcon(activity.activity_type)}
                      </div>
                      <div className="flex-1">
                        <p className="text-foreground">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(activity.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}