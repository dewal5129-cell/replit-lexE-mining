import { 
  useGetMatter, 
  useGetMatterTimeline, 
  useGetMatterTasks, 
  useGetMatterFilings,
  useAdvanceMatterStage,
  useUpdateMatter
} from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { 
  ArrowLeft, FileSignature, Search, Briefcase, Landmark, FileText, CheckCircle2, 
  Clock, AlertCircle, FileDigit, Calendar, ShieldAlert,
  User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMatterQueryKey } from "@workspace/api-client-react";

const STAGES = [
  { id: 'intake', label: 'Intake', icon: FileSignature },
  { id: 'due_diligence', label: 'Due Diligence', icon: Search },
  { id: 'engagement', label: 'Engagement', icon: Briefcase },
  { id: 'regulatory_filing', label: 'Regulatory Filing', icon: Landmark },
  { id: 'approval_tracking', label: 'Approval Tracking', icon: FileText },
  { id: 'fulfilment', label: 'Fulfilment', icon: CheckCircle2 },
  { id: 'closed', label: 'Closed', icon: ShieldAlert }
];

export default function MatterDetail() {
  const { id } = useParams();
  const matterId = Number(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: matter, isLoading: isLoadingMatter } = useGetMatter(matterId);
  const { data: timeline, isLoading: isLoadingTimeline } = useGetMatterTimeline(matterId);
  const { data: tasks, isLoading: isLoadingTasks } = useGetMatterTasks(matterId);
  const { data: filings, isLoading: isLoadingFilings } = useGetMatterFilings(matterId);

  const advanceStage = useAdvanceMatterStage();

  const handleAdvanceStage = () => {
    advanceStage.mutate(
      { id: matterId, data: { notes: "Advanced from UI" } },
      {
        onSuccess: (updatedMatter) => {
          queryClient.invalidateQueries({ queryKey: getGetMatterQueryKey(matterId) });
          toast({
            title: "Stage Advanced",
            description: `Matter is now in ${updatedMatter.stage.replace(/_/g, ' ')} stage.`,
          });
        }
      }
    );
  };

  if (isLoadingMatter) {
    return <div className="space-y-6"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (!matter) {
    return <div className="text-center py-12">Matter not found</div>;
  }

  const currentStageIndex = STAGES.findIndex(s => s.id === matter.stage);
  
  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="bg-card border rounded-lg shadow-sm p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <Link href="/matters" className="text-muted-foreground hover:text-primary transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider bg-slate-50">
                {matter.matterType.replace('_', ' ')}
              </Badge>
              {matter.priority === 'urgent' && <Badge variant="destructive" className="text-[10px] uppercase">Urgent</Badge>}
              {matter.priority === 'high' && <Badge variant="outline" className="text-[10px] uppercase text-orange-600 border-orange-200 bg-orange-50">High Priority</Badge>}
            </div>
            
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground mb-2">{matter.title}</h1>
            
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Briefcase className="w-4 h-4" />
                <span>Client: </span>
                <Link href={`/clients/${matter.clientId}`} className="font-medium text-primary hover:underline">
                  {matter.clientName}
                </Link>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <FileDigit className="w-4 h-4" />
                <span className="capitalize">{matter.mineralType.replace('_', ' ')} • {matter.licenseType.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>Opened {matter.openedAt ? format(new Date(matter.openedAt), 'MMM d, yyyy') : '-'}</span>
              </div>
            </div>
          </div>
          
          <div className="shrink-0 flex flex-col items-end gap-3">
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Lead Attorney</p>
              <p className="text-sm font-medium text-foreground">{matter.leadAttorneyName || 'Unassigned'}</p>
            </div>
            <Button 
              onClick={handleAdvanceStage} 
              disabled={matter.stage === 'closed' || advanceStage.isPending}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Advance Stage
            </Button>
          </div>
        </div>
      </div>

      {/* Stage Progress Indicator */}
      <div className="bg-white border rounded-lg shadow-sm p-6 overflow-x-auto">
        <div className="min-w-[700px]">
          <div className="flex justify-between items-center relative">
            <div className="absolute top-4 left-4 right-4 h-1 bg-slate-100 rounded" />
            <div 
              className="absolute top-4 left-4 h-1 bg-primary rounded transition-all duration-500 ease-in-out" 
              style={{ width: `calc(${(currentStageIndex / (STAGES.length - 1)) * 100}% - 32px)` }}
            />
            
            {STAGES.map((stage, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              const isFuture = idx > currentStageIndex;
              const Icon = stage.icon;
              
              return (
                <div key={stage.id} className="relative z-10 flex flex-col items-center gap-2 w-24">
                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${
                    isPast ? 'bg-primary border-primary text-primary-foreground' : 
                    isCurrent ? 'bg-white border-primary text-primary ring-4 ring-primary/20' : 
                    'bg-white border-slate-200 text-slate-400'
                  }`}>
                    {isPast ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider text-center ${
                    isCurrent ? 'text-primary' : isPast ? 'text-slate-700' : 'text-slate-400'
                  }`}>
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4 lg:w-[600px] mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="filings">Regulatory Filings</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-card border rounded-lg p-6 shadow-sm">
              <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Location & Geography</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">State / LGA</p>
                  <p className="text-sm font-medium">{matter.state || '-'} {matter.localGovernment ? `/ ${matter.localGovernment}` : ''}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Cadastral Coordinates / Area</p>
                  <p className="text-sm font-medium font-mono bg-slate-50 px-2 py-1 rounded inline-block">{matter.coordinateArea || 'Not specified'}</p>
                </div>
              </div>
            </div>

            <div className="bg-card border rounded-lg p-6 shadow-sm">
              <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Scope Description</h3>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {matter.description || <span className="text-muted-foreground italic">No description provided.</span>}
              </p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="tasks">
          <div className="bg-card border rounded-lg shadow-sm">
            <div className="p-4 border-b bg-slate-50/50 flex justify-between items-center">
              <h3 className="font-serif font-semibold text-lg">Tasks & Deliverables</h3>
              <Button size="sm" variant="outline" className="bg-white">Add Task</Button>
            </div>
            <div className="p-0 divide-y divide-border">
              {isLoadingTasks ? (
                <div className="p-6 text-center"><Skeleton className="h-10 w-full" /></div>
              ) : tasks?.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm">No tasks added to this matter yet.</div>
              ) : (
                tasks?.map(task => (
                  <div key={task.id} className="p-4 flex items-start justify-between hover:bg-slate-50/50">
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 w-4 h-4 rounded-full border flex-shrink-0 ${task.status === 'completed' ? 'bg-green-500 border-green-500' : 'border-slate-300'}`} />
                      <div>
                        <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          {task.dueDate && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {format(new Date(task.dueDate), 'MMM d')}
                            </span>
                          )}
                          {task.assigneeName && <span>{task.assigneeName}</span>}
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[10px] uppercase ${
                      task.priority === 'urgent' ? 'text-red-600 bg-red-50' : 
                      task.priority === 'high' ? 'text-orange-600 bg-orange-50' : 'bg-slate-50'
                    }`}>
                      {task.priority}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="filings">
          <div className="bg-card border rounded-lg shadow-sm">
            <div className="p-4 border-b bg-slate-50/50 flex justify-between items-center">
              <h3 className="font-serif font-semibold text-lg">Regulatory Filings</h3>
              <Button size="sm" variant="outline" className="bg-white">Record Filing</Button>
            </div>
            <div className="p-0">
              {isLoadingFilings ? (
                <div className="p-6"><Skeleton className="h-20 w-full" /></div>
              ) : filings?.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm">No filings recorded for this matter.</div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="px-6 py-3">Filing Type / Agency</th>
                      <th className="px-6 py-3">Ref Number</th>
                      <th className="px-6 py-3">Date Filed</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filings?.map(filing => (
                      <tr key={filing.id}>
                        <td className="px-6 py-4">
                          <p className="font-medium text-foreground">{filing.filingType.replace(/_/g, ' ')}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{filing.agency.replace(/_/g, ' ')}</p>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs">{filing.referenceNumber || '-'}</td>
                        <td className="px-6 py-4 text-muted-foreground text-xs">
                          {filing.filedAt ? format(new Date(filing.filedAt), 'MMM d, yyyy') : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="outline" className="text-[10px] uppercase bg-slate-50">
                            {filing.status.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <div className="bg-card border rounded-lg shadow-sm p-6">
            <h3 className="font-serif font-semibold text-lg mb-6">Activity Timeline</h3>
            {isLoadingTimeline ? (
              <div className="space-y-4"><Skeleton className="h-10 w-full" /></div>
            ) : timeline?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity recorded.</p>
            ) : (
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-slate-200">
                {timeline?.map((log, index) => (
                  <div key={log.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-primary text-white shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
                      <div className="w-2 h-2 rounded-full bg-white"></div>
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white border border-slate-200 p-4 rounded-lg shadow-sm">
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10">
                          {log.action.replace(/_/g, ' ')}
                        </Badge>
                        <time className="text-xs font-medium text-slate-400">{format(new Date(log.createdAt), 'MMM d, h:mm a')}</time>
                      </div>
                      <div className="text-sm text-foreground font-medium mt-2">{log.description}</div>
                      {log.performedBy && (
                        <div className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                          <User className="w-3 h-3" /> {log.performedBy}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
