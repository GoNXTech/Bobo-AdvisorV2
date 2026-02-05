 import { useState, useEffect, useCallback } from 'react';
 import { Header } from '@/components/Header';
 import { supabase } from '@/integrations/supabase/client';
 import { 
   Clock, AlertTriangle, CheckCircle, Users, 
   Search, Phone, Mail, Eye, User,
   FileText, TrendingUp, Download, Loader2
 } from 'lucide-react';
 import { Card, CardContent } from '@/components/ui/card';
 import { Input } from '@/components/ui/input';
 import { Button } from '@/components/ui/button';
 import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
 import { Badge } from '@/components/ui/badge';
 import { RequestDetailsModal } from '@/components/engineering/RequestDetailsModal';
 import { ResponseModal } from '@/components/engineering/ResponseModal';
 import { cn } from '@/lib/utils';
 import { useToast } from '@/hooks/use-toast';
 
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
   assigned_at?: string;
   source_page?: string;
  wizard_context?: unknown;
  attachments?: unknown;
   sla_response_due_at?: string;
   first_response_at?: string;
   response_time_minutes?: number;
   estimated_deal_value?: number;
   created_at: string;
   updated_at: string;
   user_id?: string;
 }
 
 interface Engineer {
   id: string;
   email: string;
   full_name: string;
 }
 
 export default function EngineeringDashboard() {
   const [requests, setRequests] = useState<PresalesRequest[]>([]);
   const [filteredRequests, setFilteredRequests] = useState<PresalesRequest[]>([]);
   const [isLoading, setIsLoading] = useState(true);
   const [stats, setStats] = useState({
     new: 0,
     assigned: 0,
     overdue: 0,
     avgResponseTime: 0
   });
   
   const [filters, setFilters] = useState({
     status: 'all',
     priority: 'all',
     assignedTo: 'all',
     searchQuery: ''
   });
   
   const [selectedRequest, setSelectedRequest] = useState<PresalesRequest | null>(null);
   const [showDetailsModal, setShowDetailsModal] = useState(false);
   const [showResponseModal, setShowResponseModal] = useState(false);
   const [engineers, setEngineers] = useState<Engineer[]>([]);
   const [isAdmin, setIsAdmin] = useState(false);
   const { toast } = useToast();
 
   const loadRequests = useCallback(async () => {
     try {
       const { data, error } = await supabase
         .from('presales_requests')
         .select('*')
         .in('status', ['pending', 'assigned', 'contacted', 'in_progress'])
         .order('created_at', { ascending: true });
 
       if (error) throw error;
       setRequests(data || []);
     } catch (error) {
       console.error('Error loading requests:', error);
       toast({
         title: 'Error',
         description: 'Failed to load requests',
         variant: 'destructive'
       });
     } finally {
       setIsLoading(false);
     }
   }, [toast]);
 
   const loadEngineers = useCallback(async () => {
     try {
       // Get users with admin role as engineers
       const { data: roleData } = await supabase
         .from('user_roles')
         .select('user_id')
         .eq('role', 'admin');
 
       if (roleData && roleData.length > 0) {
         const userIds = roleData.map(r => r.user_id);
         const { data: profiles } = await supabase
           .from('profiles')
           .select('id, email, full_name')
           .in('id', userIds);
 
         if (profiles) {
           setEngineers(profiles.map(p => ({
             id: p.id,
             email: p.email,
             full_name: p.full_name
           })));
         }
       }
     } catch (error) {
       console.error('Error loading engineers:', error);
     }
   }, []);
 
   const checkAdminStatus = useCallback(async () => {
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
   }, []);
 
   useEffect(() => {
     loadRequests();
     loadEngineers();
     checkAdminStatus();
     
     // Real-time subscription for updates
     const channel = supabase
       .channel('presales_requests_changes')
       .on('postgres_changes', 
         { event: '*', schema: 'public', table: 'presales_requests' },
         (payload) => {
           if (payload.eventType === 'INSERT') {
             setRequests(prev => [payload.new as PresalesRequest, ...prev]);
           } else if (payload.eventType === 'UPDATE') {
             setRequests(prev => prev.map(r => 
               r.id === payload.new.id ? payload.new as PresalesRequest : r
             ));
           } else if (payload.eventType === 'DELETE') {
             setRequests(prev => prev.filter(r => r.id !== payload.old.id));
           }
         }
       )
       .subscribe();
 
     // Refresh every minute to update SLA timers
     const interval = setInterval(() => {
       setFilteredRequests(prev => [...prev]);
     }, 60000);
 
     return () => {
       supabase.removeChannel(channel);
       clearInterval(interval);
     };
   }, [loadRequests, loadEngineers, checkAdminStatus]);
 
   useEffect(() => {
     calculateStats();
     applyFilters();
   }, [requests, filters]);
 
   function calculateStats() {
     const newCount = requests.filter(r => r.status === 'pending').length;
     const assignedCount = requests.filter(r => r.status === 'assigned').length;
     const overdue = requests.filter(r => 
       r.sla_response_due_at && 
       new Date(r.sla_response_due_at) < new Date() &&
       !r.first_response_at
     ).length;
 
     const respondedRequests = requests.filter(r => r.response_time_minutes);
     const avgTime = respondedRequests.length > 0
       ? respondedRequests.reduce((sum, r) => sum + (r.response_time_minutes || 0), 0) / respondedRequests.length
       : 0;
 
     setStats({
       new: newCount,
       assigned: assignedCount,
       overdue: overdue,
       avgResponseTime: avgTime / 60
     });
   }
 
   function applyFilters() {
     let filtered = [...requests];
 
     if (filters.status !== 'all') {
       filtered = filtered.filter(r => r.status === filters.status);
     }
 
     if (filters.priority !== 'all') {
       filtered = filtered.filter(r => r.priority === filters.priority);
     }
 
     if (filters.assignedTo !== 'all') {
       if (filters.assignedTo === 'unassigned') {
         filtered = filtered.filter(r => !r.assigned_to);
       } else {
         filtered = filtered.filter(r => r.assigned_to === filters.assignedTo);
       }
     }
 
     if (filters.searchQuery) {
       const query = filters.searchQuery.toLowerCase();
       filtered = filtered.filter(r =>
         r.name.toLowerCase().includes(query) ||
         r.email.toLowerCase().includes(query) ||
         r.company.toLowerCase().includes(query) ||
         r.description.toLowerCase().includes(query)
       );
     }
 
     // Sort by priority (urgent first) then by creation date
     const priorityOrder: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
     filtered.sort((a, b) => {
       const aPriority = priorityOrder[a.priority] ?? 2;
       const bPriority = priorityOrder[b.priority] ?? 2;
       if (aPriority !== bPriority) return aPriority - bPriority;
       return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
     });
 
     setFilteredRequests(filtered);
   }
 
   async function handleAssign(requestId: string, engineerId: string) {
     try {
       const engineer = engineers.find(e => e.id === engineerId);
       
       await supabase
         .from('presales_requests')
         .update({
           assigned_to: engineer?.full_name || engineer?.email,
           assigned_at: new Date().toISOString(),
           status: 'assigned'
         })
         .eq('id', requestId);
 
       // Log activity
       const { data: { user } } = await supabase.auth.getUser();
       await supabase
         .from('presales_request_activities')
         .insert({
           request_id: requestId,
           activity_type: 'assigned',
           description: `Request assigned to ${engineer?.full_name || 'engineer'}`,
           performed_by: user?.id
         });
 
       toast({
         title: 'Request Assigned',
         description: `Assigned to ${engineer?.full_name}`,
       });
 
       await loadRequests();
     } catch (error) {
       console.error('Error assigning request:', error);
       toast({
         title: 'Error',
         description: 'Failed to assign request',
         variant: 'destructive'
       });
     }
   }
 
   function getSLAStatus(request: PresalesRequest): string {
     if (request.first_response_at) {
       return 'responded';
     }
 
     if (!request.sla_response_due_at) {
       return 'ok';
     }
 
     const now = new Date();
     const dueTime = new Date(request.sla_response_due_at);
     const timeLeft = dueTime.getTime() - now.getTime();
     const hoursLeft = timeLeft / (1000 * 60 * 60);
 
     if (timeLeft < 0) {
       return 'overdue';
     } else if (hoursLeft < 1) {
       return 'critical';
     } else if (hoursLeft < 2) {
       return 'warning';
     }
     return 'ok';
   }
 
   function formatTimeLeft(request: PresalesRequest): string {
     if (request.first_response_at) {
       return 'Responded';
     }
 
     if (!request.sla_response_due_at) {
       return 'No SLA';
     }
 
     const now = new Date();
     const dueTime = new Date(request.sla_response_due_at);
     const timeLeft = dueTime.getTime() - now.getTime();
     
     if (timeLeft < 0) {
       const overdue = Math.abs(timeLeft);
       const hours = Math.floor(overdue / (1000 * 60 * 60));
       const minutes = Math.floor((overdue % (1000 * 60 * 60)) / (1000 * 60));
       return `Overdue by ${hours}h ${minutes}m`;
     }
 
     const hours = Math.floor(timeLeft / (1000 * 60 * 60));
     const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
     return `${hours}h ${minutes}m left`;
   }
 
   function getPriorityBadge(priority: string) {
     const badges: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
       urgent: { variant: 'destructive', label: '⚠️ URGENT' },
       high: { variant: 'default', label: '🟡 HIGH' },
       normal: { variant: 'secondary', label: '🔵 NORMAL' },
       low: { variant: 'outline', label: '⚪ LOW' }
     };
     return badges[priority] || badges.normal;
   }
 
   if (!isAdmin) {
     return (
       <>
         <Header />
         <div className="container mx-auto py-16 text-center">
           <AlertTriangle className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
           <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
           <p className="text-muted-foreground">You need admin privileges to access this dashboard.</p>
         </div>
       </>
     );
   }
 
   return (
     <>
       <Header />
       <div className="container mx-auto py-8 px-4 max-w-7xl">
         {/* Dashboard Header */}
         <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
           <div>
             <h1 className="text-3xl font-bold flex items-center gap-3">
               🎯 Expert Assistance Queue
             </h1>
             <p className="text-muted-foreground mt-1">
               Manage customer requests and track response times
             </p>
           </div>
           
           <Button variant="outline" className="gap-2">
             <Download className="w-4 h-4" />
             Export Report
           </Button>
         </div>
 
         {/* Stats Cards */}
         <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
           <Card>
             <CardContent className="pt-6">
               <div className="flex items-center gap-4">
                 <div className="p-3 rounded-xl bg-destructive/10">
                   <AlertTriangle className="w-6 h-6 text-destructive" />
                 </div>
                 <div>
                   <p className="text-3xl font-bold">{stats.new}</p>
                   <p className="text-sm text-muted-foreground">New Requests</p>
                 </div>
               </div>
             </CardContent>
           </Card>
 
           <Card>
             <CardContent className="pt-6">
               <div className="flex items-center gap-4">
                 <div className="p-3 rounded-xl bg-primary/10">
                   <Users className="w-6 h-6 text-primary" />
                 </div>
                 <div>
                   <p className="text-3xl font-bold">{stats.assigned}</p>
                   <p className="text-sm text-muted-foreground">Assigned</p>
                 </div>
               </div>
             </CardContent>
           </Card>
 
           <Card>
             <CardContent className="pt-6">
               <div className="flex items-center gap-4">
                 <div className={cn(
                   "p-3 rounded-xl",
                   stats.overdue > 0 ? "bg-destructive/20" : "bg-muted"
                 )}>
                   <Clock className={cn(
                     "w-6 h-6",
                     stats.overdue > 0 ? "text-destructive" : "text-muted-foreground"
                   )} />
                 </div>
                 <div>
                   <p className={cn(
                     "text-3xl font-bold",
                     stats.overdue > 0 && "text-destructive"
                   )}>{stats.overdue}</p>
                   <p className="text-sm text-muted-foreground">Overdue</p>
                 </div>
               </div>
             </CardContent>
           </Card>
 
           <Card>
             <CardContent className="pt-6">
               <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent">
                  <TrendingUp className="w-6 h-6 text-accent-foreground" />
                </div>
                 <div>
                   <p className="text-3xl font-bold">{stats.avgResponseTime.toFixed(1)}h</p>
                   <p className="text-sm text-muted-foreground">Avg Response</p>
                 </div>
               </div>
             </CardContent>
           </Card>
         </div>
 
         {/* Filters */}
         <div className="flex flex-col md:flex-row gap-3 mb-6">
           <div className="relative flex-1">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
             <Input
               placeholder="Search by name, email, company..."
               value={filters.searchQuery}
               onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
               className="pl-10"
             />
           </div>
 
           <Select
             value={filters.status}
             onValueChange={(value) => setFilters({ ...filters, status: value })}
           >
             <SelectTrigger className="w-full md:w-[160px]">
               <SelectValue placeholder="All Statuses" />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="all">All Statuses</SelectItem>
               <SelectItem value="pending">New</SelectItem>
               <SelectItem value="assigned">Assigned</SelectItem>
               <SelectItem value="contacted">Contacted</SelectItem>
               <SelectItem value="in_progress">In Progress</SelectItem>
             </SelectContent>
           </Select>
 
           <Select
             value={filters.priority}
             onValueChange={(value) => setFilters({ ...filters, priority: value })}
           >
             <SelectTrigger className="w-full md:w-[150px]">
               <SelectValue placeholder="All Priorities" />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="all">All Priorities</SelectItem>
               <SelectItem value="urgent">Urgent</SelectItem>
               <SelectItem value="high">High</SelectItem>
               <SelectItem value="normal">Normal</SelectItem>
               <SelectItem value="low">Low</SelectItem>
             </SelectContent>
           </Select>
 
           <Select
             value={filters.assignedTo}
             onValueChange={(value) => setFilters({ ...filters, assignedTo: value })}
           >
             <SelectTrigger className="w-full md:w-[180px]">
               <SelectValue placeholder="All Engineers" />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="all">All Engineers</SelectItem>
               <SelectItem value="unassigned">Unassigned</SelectItem>
               {engineers.map(eng => (
                 <SelectItem key={eng.id} value={eng.id}>
                   {eng.full_name}
                 </SelectItem>
               ))}
             </SelectContent>
           </Select>
         </div>
 
         {/* Request Queue */}
         <div className="space-y-4">
           {isLoading ? (
             <div className="flex items-center justify-center py-16">
               <Loader2 className="w-8 h-8 animate-spin text-primary" />
             </div>
           ) : filteredRequests.length === 0 ? (
             <Card>
               <CardContent className="py-16 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-primary mb-4" />
                 <h3 className="text-xl font-semibold mb-2">All caught up!</h3>
                 <p className="text-muted-foreground">No pending requests at the moment.</p>
               </CardContent>
             </Card>
           ) : (
             filteredRequests.map(request => {
               const slaStatus = getSLAStatus(request);
               const priorityBadge = getPriorityBadge(request.priority);
 
               return (
                 <Card 
                   key={request.id} 
                   className={cn(
                     "transition-all hover:shadow-md",
                     slaStatus === 'overdue' && "border-destructive bg-destructive/5",
                    slaStatus === 'critical' && "border-primary bg-primary/5"
                   )}
                 >
                   <CardContent className="p-6">
                     {/* Request Header */}
                     <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                       <div className="flex items-center gap-3">
                         <Badge variant={priorityBadge.variant}>
                           {priorityBadge.label}
                         </Badge>
                         <Badge 
                           variant={slaStatus === 'overdue' ? 'destructive' : slaStatus === 'critical' ? 'default' : 'secondary'}
                           className="gap-1"
                         >
                           <Clock className="w-3 h-3" />
                           {formatTimeLeft(request)}
                         </Badge>
                       </div>
                       <div className="flex items-center gap-3 text-sm text-muted-foreground">
                         <span className="font-mono">#{request.request_number}</span>
                         <span>
                           {new Date(request.created_at).toLocaleDateString('en-US', {
                             month: 'short',
                             day: 'numeric',
                             hour: '2-digit',
                             minute: '2-digit'
                           })}
                         </span>
                       </div>
                     </div>
 
                     {/* Request Content */}
                     <div className="mb-4">
                       <h3 className="text-lg font-semibold mb-1">
                         {request.company} - {request.source_page?.replace(/_/g, ' ') || 'General Inquiry'}
                       </h3>
                       
                       <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mb-3">
                         <span className="font-medium text-foreground">{request.name}</span>
                         <span>•</span>
                         <span>{request.email}</span>
                         {request.phone && (
                           <>
                             <span>•</span>
                             <span>{request.phone}</span>
                           </>
                         )}
                       </div>
 
                       <p className="text-muted-foreground line-clamp-2">
                         "{request.description}"
                       </p>
 
                       <div className="flex flex-wrap gap-2 mt-3">
                          {request.attachments && Array.isArray(request.attachments) && request.attachments.length > 0 && (
                           <Badge variant="outline" className="gap-1">
                             <FileText className="w-3 h-3" />
                              {(request.attachments as unknown[]).length} file{(request.attachments as unknown[]).length > 1 ? 's' : ''}
                           </Badge>
                         )}
                         
                          {request.wizard_context && typeof request.wizard_context === 'object' && request.wizard_context !== null && Object.keys(request.wizard_context as object).length > 0 && (
                           <Badge variant="outline" className="gap-1">
                             <CheckCircle className="w-3 h-3" />
                             Context saved
                           </Badge>
                         )}
                         
                         {(request.estimated_deal_value ?? 0) > 0 && (
                            <Badge variant="secondary" className="gap-1">
                             💰 ${(request.estimated_deal_value ?? 0).toLocaleString()} opportunity
                           </Badge>
                         )}
 
                         {request.preferred_contact_method && (
                           <Badge variant="outline" className="gap-1">
                             {request.preferred_contact_method === 'phone' ? (
                               <><Phone className="w-3 h-3" /> Phone</>
                             ) : request.preferred_contact_method === 'email' ? (
                               <><Mail className="w-3 h-3" /> Email</>
                             ) : (
                               <>📞 ✉️ Both</>
                             )}
                           </Badge>
                         )}
                       </div>
                     </div>
 
                     {/* Assigned Engineer */}
                     {request.assigned_to && (
                       <div className="flex items-center gap-2 text-sm text-primary bg-primary/5 rounded-lg px-3 py-2 mb-4">
                         <User className="w-4 h-4" />
                         <span className="font-medium">Assigned to: {request.assigned_to}</span>
                       </div>
                     )}
 
                     {/* Request Actions */}
                     <div className="flex flex-wrap gap-3 pt-4 border-t">
                       {!request.assigned_to && (
                         <Select
                           onValueChange={(value) => handleAssign(request.id, value)}
                         >
                           <SelectTrigger className="w-[180px] border-primary text-primary">
                             <User className="w-4 h-4 mr-2" />
                             <SelectValue placeholder="Assign to..." />
                           </SelectTrigger>
                           <SelectContent>
                             {engineers.map(eng => (
                               <SelectItem key={eng.id} value={eng.id}>
                                 {eng.full_name}
                               </SelectItem>
                             ))}
                           </SelectContent>
                         </Select>
                       )}
 
                       {request.phone && (
                         <Button 
                           variant="outline" 
                           size="sm"
                           onClick={() => window.open(`tel:${request.phone}`, '_self')}
                         >
                           <Phone className="w-4 h-4 mr-2" />
                           Call
                         </Button>
                       )}
 
                       <Button 
                         variant="outline" 
                         size="sm"
                         onClick={() => {
                           setSelectedRequest(request);
                           setShowResponseModal(true);
                         }}
                       >
                         <Mail className="w-4 h-4 mr-2" />
                         Send Email
                       </Button>
 
                       <Button 
                         variant="outline" 
                         size="sm"
                         onClick={() => {
                           setSelectedRequest(request);
                           setShowDetailsModal(true);
                         }}
                       >
                         <Eye className="w-4 h-4 mr-2" />
                         View Details
                       </Button>
                     </div>
                   </CardContent>
                 </Card>
               );
             })
           )}
         </div>
 
         {/* Modals */}
         {showDetailsModal && selectedRequest && (
           <RequestDetailsModal
             request={selectedRequest}
             onClose={() => {
               setShowDetailsModal(false);
               setSelectedRequest(null);
             }}
             onUpdate={loadRequests}
           />
         )}
 
         {showResponseModal && selectedRequest && (
           <ResponseModal
             request={selectedRequest}
             onClose={() => {
               setShowResponseModal(false);
               setSelectedRequest(null);
             }}
             onSent={loadRequests}
           />
         )}
       </div>
     </>
   );
 }