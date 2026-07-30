import { useGetDashboardSummary, useGetDashboardRecentActivity, useGetDashboardUpcomingDeadlines, useGetDashboardPipeline } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { 
  Briefcase, 
  Users, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  ChevronRight,
  TrendingUp,
  Activity,
  Calendar
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: isLoadingActivity } = useGetDashboardRecentActivity();
  const { data: deadlines, isLoading: isLoadingDeadlines } = useGetDashboardUpcomingDeadlines();
  const { data: pipeline, isLoading: isLoadingPipeline } = useGetDashboardPipeline();

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'intake': return 'bg-slate-100 text-slate-800 border-slate-200';
      case 'due_diligence': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'engagement': return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'regulatory_filing': return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'approval_tracking': return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'fulfilment': return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'closed': return 'bg-green-50 text-green-800 border-green-200';
      default: return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'urgent': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Overview</h1>
          <p className="text-muted-foreground mt-1 text-sm">Practice metrics and active pipelines</p>
        </div>
        <div className="flex gap-3">
          <Link href="/clients/new">
            <Button variant="outline" className="font-medium">New Client</Button>
          </Link>
          <Link href="/matters/new">
            <Button className="font-medium shadow-sm bg-primary text-primary-foreground hover:bg-primary/90">
              Open Matter
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoadingSummary ? (
          Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)
        ) : summary ? (
          <>
            <div className="bg-card border rounded-lg p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-2 text-muted-foreground">
                <Briefcase className="w-5 h-5 text-primary" />
                <h3 className="font-medium text-sm uppercase tracking-wider">Active Matters</h3>
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold font-serif">{summary.activeMatters}</span>
                <span className="text-sm text-muted-foreground mb-1">of {summary.totalMatters} total</span>
              </div>
            </div>
            
            <div className="bg-card border rounded-lg p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-2 text-muted-foreground">
                <Users className="w-5 h-5 text-primary" />
                <h3 className="font-medium text-sm uppercase tracking-wider">Total Clients</h3>
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold font-serif">{summary.totalClients}</span>
              </div>
            </div>

            <div className="bg-card border rounded-lg p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-2 text-muted-foreground">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="font-medium text-sm uppercase tracking-wider">Pending Filings</h3>
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold font-serif">{summary.pendingFilingsCount}</span>
                {summary.pendingFilingsCount > 0 && (
                  <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full mb-1">Needs attention</span>
                )}
              </div>
            </div>

            <div className="bg-card border rounded-lg p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-2 text-muted-foreground">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <h3 className="font-medium text-sm uppercase tracking-wider">Overdue Tasks</h3>
              </div>
              <div className="flex items-end gap-2">
                <span className={`text-3xl font-bold font-serif ${summary.overdueTasksCount > 0 ? 'text-destructive' : 'text-foreground'}`}>
                  {summary.overdueTasksCount}
                </span>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Pipeline */}
          <div className="bg-card border rounded-lg shadow-sm flex flex-col h-[400px]">
            <div className="p-5 border-b flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h2 className="font-serif font-semibold text-lg">Matter Pipeline</h2>
              </div>
              <Link href="/matters" className="text-sm font-medium text-primary hover:underline flex items-center">
                View all <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
            <div className="p-5 flex-1 overflow-x-auto flex items-end gap-2 items-stretch">
              {isLoadingPipeline ? (
                <div className="w-full h-full flex gap-2">
                  {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="flex-1 h-full" />)}
                </div>
              ) : pipeline ? (
                pipeline.map((stage) => (
                  <div key={stage.stage} className="flex-1 flex flex-col min-w-[120px] bg-slate-50/50 rounded-md border border-slate-100 p-2">
                    <div className="text-center mb-3">
                      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 truncate px-1" title={stage.label}>
                        {stage.label}
                      </div>
                      <div className="text-2xl font-serif font-bold text-foreground">{stage.count}</div>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar">
                      {stage.matters?.map((matter) => (
                        <Link key={matter.id} href={`/matters/${matter.id}`}>
                          <div className="bg-white border rounded p-2 text-xs shadow-sm hover:border-primary/50 transition-colors cursor-pointer cursor-pointer hover-elevate">
                            <div className="font-medium text-foreground truncate mb-1" title={matter.title}>{matter.title}</div>
                            <div className="text-muted-foreground truncate">{matter.clientName}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))
              ) : null}
            </div>
          </div>

          {/* Activity Log */}
          <div className="bg-card border rounded-lg shadow-sm">
            <div className="p-5 border-b flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <h2 className="font-serif font-semibold text-lg">Recent Activity</h2>
            </div>
            <div className="p-0">
              {isLoadingActivity ? (
                <div className="p-5 space-y-4">
                  {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : activity && activity.length > 0 ? (
                <div className="divide-y divide-border">
                  {activity.map((log) => (
                    <div key={log.id} className="p-4 flex items-start gap-4 hover:bg-slate-50/50 transition-colors">
                      <div className="w-2 h-2 mt-2 rounded-full bg-primary/40 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {log.performedBy && <span className="font-semibold">{log.performedBy}</span>}
                          {' '}{log.description}
                        </p>
                        {log.matterTitle && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">
                            Matter: {log.matterTitle}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1.5">
                          {format(new Date(log.createdAt), 'MMM d, yyyy • h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground text-sm">No recent activity</div>
              )}
            </div>
          </div>
        </div>

        {/* Deadlines */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-card border rounded-lg shadow-sm">
            <div className="p-5 border-b flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="font-serif font-semibold text-lg">Upcoming Deadlines</h2>
            </div>
            
            <div className="p-5 space-y-6">
              {isLoadingDeadlines ? (
                <div className="space-y-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : deadlines ? (
                <>
                  {deadlines.tasks?.length > 0 ? (
                    <div>
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Tasks</h3>
                      <div className="space-y-3">
                        {deadlines.tasks.map((task) => (
                          <div key={task.id} className="flex gap-3 items-start">
                            <div className="w-10 text-center shrink-0">
                              <div className="text-xs font-bold text-foreground">{task.dueDate ? format(new Date(task.dueDate), 'MMM') : '-'}</div>
                              <div className="text-lg font-serif font-bold text-primary">{task.dueDate ? format(new Date(task.dueDate), 'd') : '-'}</div>
                            </div>
                            <div className="flex-1 bg-slate-50 border rounded-md p-3 text-sm">
                              <div className="font-medium text-foreground mb-1">{task.title}</div>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="outline" className={`text-[10px] uppercase ${getPriorityColor(task.priority)}`}>
                                  {task.priority}
                                </Badge>
                                {task.assigneeName && (
                                  <span className="text-xs text-muted-foreground">{task.assigneeName}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {deadlines.filings?.length > 0 ? (
                    <div>
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Regulatory Filings</h3>
                      <div className="space-y-3">
                        {deadlines.filings.map((filing) => (
                          <div key={filing.id} className="flex gap-3 items-start">
                            <div className="w-10 text-center shrink-0">
                              <div className="text-xs font-bold text-foreground">{filing.expectedResponseDate ? format(new Date(filing.expectedResponseDate), 'MMM') : '-'}</div>
                              <div className="text-lg font-serif font-bold text-primary">{filing.expectedResponseDate ? format(new Date(filing.expectedResponseDate), 'd') : '-'}</div>
                            </div>
                            <div className="flex-1 bg-slate-50 border rounded-md p-3 text-sm">
                              <div className="font-medium text-foreground mb-1">{filing.filingType.replace(/_/g, ' ')}</div>
                              <div className="text-xs text-muted-foreground mb-2">Agency: {filing.agency.replace(/_/g, ' ')}</div>
                              <Badge variant="outline" className="text-[10px] uppercase bg-amber-50 text-amber-700 border-amber-200">
                                {filing.status.replace(/_/g, ' ')}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {deadlines.tasks?.length === 0 && deadlines.filings?.length === 0 && (
                    <div className="text-center text-muted-foreground text-sm py-4">
                      No upcoming deadlines in the next 14 days.
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
