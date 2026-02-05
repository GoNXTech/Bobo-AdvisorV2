 import { useState, useEffect } from 'react';
 import { X, Download, Clock, FileText, User } from 'lucide-react';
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
 }
 
 interface Activity {
   id: string;
   activity_type: string;
   description: string;
   performed_by?: string;
   created_at: string;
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
   const { toast } = useToast();
 
   useEffect(() => {
     loadActivities();
   }, [request.id]);
 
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
 
   async function handleStatusChange(newStatus: string) {
     try {
       const updateData: Record<string, unknown> = { status: newStatus };
       
       if (newStatus === 'contacted' && !request.first_response_at) {
         updateData.first_response_at = new Date().toISOString();
         updateData.response_time_minutes = Math.floor(
           (new Date().getTime() - new Date(request.created_at).getTime()) / (1000 * 60)
         );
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
 
   return (
     <Dialog open onOpenChange={onClose}>
       <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
         <DialogHeader>
           <DialogTitle className="flex items-center gap-3">
             Request Details
             <Badge variant="outline" className="font-mono">
               #{request.request_number}
             </Badge>
           </DialogTitle>
         </DialogHeader>
 
         <ScrollArea className="flex-1 pr-4">
           <div className="space-y-6">
             {/* Customer Information */}
             <div>
               <h3 className="font-semibold mb-3">Customer Information</h3>
               <div className="grid grid-cols-2 gap-4 text-sm">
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
 
             {/* Customer Needs */}
             <div>
               <h3 className="font-semibold mb-3">Customer Needs</h3>
               <div className="p-4 bg-muted rounded-lg text-sm">
                 {request.description}
               </div>
             </div>
 
             {/* Wizard Progress */}
            {request.wizard_context && typeof request.wizard_context === 'object' && Object.keys(request.wizard_context as object).length > 0 && (
               <div>
                 <h3 className="font-semibold mb-3">Wizard Context (Saved Progress)</h3>
                 <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto">
                   {JSON.stringify(request.wizard_context, null, 2)}
                 </pre>
               </div>
             )}
 
             {/* Attached Files */}
            {request.attachments && Array.isArray(request.attachments) && request.attachments.length > 0 && (
               <div>
                 <h3 className="font-semibold mb-3">Attached Files</h3>
                 <div className="space-y-2">
                  {(request.attachments as Array<{ name: string; path: string; size: number }>).map((file, index) => (
                     <div 
                       key={index} 
                       className="flex items-center justify-between p-3 bg-muted rounded-lg"
                     >
                       <div className="flex items-center gap-3">
                         <FileText className="w-5 h-5 text-muted-foreground" />
                         <span className="text-sm font-medium">{file.name}</span>
                         <span className="text-xs text-muted-foreground">
                           ({(file.size / 1024).toFixed(1)} KB)
                         </span>
                       </div>
                       <Button variant="ghost" size="sm">
                         <Download className="w-4 h-4" />
                       </Button>
                     </div>
                   ))}
                 </div>
               </div>
             )}
 
             {/* Status Management */}
             <div>
               <h3 className="font-semibold mb-3">Manage Request</h3>
               <div className="flex items-center gap-3">
                 <span className="text-sm text-muted-foreground">Update Status:</span>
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
             </div>
 
             {/* Activity Log */}
             <div>
               <h3 className="font-semibold mb-3">Activity Log</h3>
               
               <div className="mb-4">
                 <Textarea
                   value={notes}
                   onChange={(e) => setNotes(e.target.value)}
                   placeholder="Add internal note..."
                   className="mb-2"
                   rows={3}
                 />
                 <Button 
                   onClick={handleAddNote}
                   disabled={isAddingNote || !notes.trim()}
                   size="sm"
                 >
                   {isAddingNote ? 'Adding...' : 'Add Note'}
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