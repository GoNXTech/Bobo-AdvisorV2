 import { useState } from 'react';
 import { Send, Loader2 } from 'lucide-react';
 import { supabase } from '@/integrations/supabase/client';
 import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
   DialogFooter,
 } from '@/components/ui/dialog';
 import { Button } from '@/components/ui/button';
 import { Input } from '@/components/ui/input';
 import { Textarea } from '@/components/ui/textarea';
 import { Label } from '@/components/ui/label';
 import { useToast } from '@/hooks/use-toast';
 
 interface PresalesRequest {
   id: string;
   request_number: string;
   name: string;
   email: string;
   company: string;
   source_page?: string;
   created_at: string;
 }
 
 interface ResponseModalProps {
   request: PresalesRequest;
   onClose: () => void;
   onSent: () => void;
 }
 
 export function ResponseModal({ request, onClose, onSent }: ResponseModalProps) {
   const [subject, setSubject] = useState(
     `Re: Your request for assistance - ${request.company}`
   );
   const [message, setMessage] = useState('');
   const [isSending, setIsSending] = useState(false);
   const { toast } = useToast();
 
   const templates = {
     initial_response: `Hi ${request.name},
 
 Thank you for reaching out! I've reviewed your request and I'm here to help you with ${request.source_page?.replace(/_/g, ' ') || 'your inquiry'}.
 
 Based on what you've described, I'd like to discuss a few options with you. Would you be available for a quick call this week?
 
 Best regards,
 Pre-Sales Engineering Team`,
 
     schedule_call: `Hi ${request.name},
 
 I'd like to schedule a call to discuss your needs in more detail. 
 
 Please let me know what times work best for you and I'll send over a calendar invite.
 
 Best regards,
 Pre-Sales Engineering Team`,
 
     send_resources: `Hi ${request.name},
 
 I've put together some resources that should help with your ${request.source_page?.replace(/_/g, ' ') || 'request'}:
 
 [Add resources/links here]
 
 Let me know if you have any questions!
 
 Best regards,
 Pre-Sales Engineering Team`
   };
 
   async function handleSend() {
     if (!message.trim()) return;
     
     setIsSending(true);
 
     try {
       // Update request status
       await supabase
         .from('presales_requests')
         .update({
           status: 'contacted',
           first_response_at: new Date().toISOString(),
           response_time_minutes: Math.floor(
             (new Date().getTime() - new Date(request.created_at).getTime()) / (1000 * 60)
           )
         })
         .eq('id', request.id);
 
       // Log activity
       const { data: { user } } = await supabase.auth.getUser();
       await supabase
         .from('presales_request_activities')
         .insert({
           request_id: request.id,
           activity_type: 'email_sent',
           description: `Email sent: "${subject}"`,
           performed_by: user?.id,
           metadata: { subject, message }
         });
 
       toast({
         title: 'Email Logged',
         description: 'Response recorded. Send the email from your mail client.',
       });
 
       // Open mailto link for actual sending
       const mailtoLink = `mailto:${request.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
       window.open(mailtoLink, '_blank');
 
       onSent();
       onClose();
 
     } catch (error) {
       console.error('Error logging response:', error);
       toast({
         title: 'Error',
         description: 'Failed to log response',
         variant: 'destructive'
       });
     } finally {
       setIsSending(false);
     }
   }
 
   return (
     <Dialog open onOpenChange={onClose}>
       <DialogContent className="max-w-2xl">
         <DialogHeader>
           <DialogTitle>Send Email Response</DialogTitle>
         </DialogHeader>
 
         <div className="space-y-4">
           <div className="p-3 bg-muted rounded-lg text-sm">
             <strong>To:</strong> {request.name} ({request.email})
           </div>
 
           <div>
             <Label className="text-sm font-medium mb-2 block">Quick Templates</Label>
             <div className="flex flex-wrap gap-2">
               <Button 
                 variant="outline" 
                 size="sm"
                 onClick={() => setMessage(templates.initial_response)}
               >
                 Initial Response
               </Button>
               <Button 
                 variant="outline" 
                 size="sm"
                 onClick={() => setMessage(templates.schedule_call)}
               >
                 Schedule Call
               </Button>
               <Button 
                 variant="outline" 
                 size="sm"
                 onClick={() => setMessage(templates.send_resources)}
               >
                 Send Resources
               </Button>
             </div>
           </div>
 
           <div>
             <Label htmlFor="subject">Subject</Label>
             <Input
               id="subject"
               value={subject}
               onChange={(e) => setSubject(e.target.value)}
               className="mt-1"
             />
           </div>
 
           <div>
             <Label htmlFor="message">Message</Label>
             <Textarea
               id="message"
               value={message}
               onChange={(e) => setMessage(e.target.value)}
               rows={12}
               placeholder="Write your response..."
               className="mt-1"
             />
           </div>
         </div>
 
         <DialogFooter>
           <Button variant="outline" onClick={onClose}>
             Cancel
           </Button>
           <Button 
             onClick={handleSend}
             disabled={isSending || !message.trim()}
           >
             {isSending ? (
               <>
                 <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                 Sending...
               </>
             ) : (
               <>
                 <Send className="w-4 h-4 mr-2" />
                 Send Email
               </>
             )}
           </Button>
         </DialogFooter>
       </DialogContent>
     </Dialog>
   );
 }