import { 
  useGetMatter, 
  useGetMatterTimeline, 
  useGetMatterTasks, 
  useGetMatterFilings,
  useAdvanceMatterStage,
} from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { 
  ArrowLeft, FileSignature, Search, Briefcase, Landmark, FileText, CheckCircle2, 
  Clock, Scale, Gavel, FileSearch, HandshakeIcon, Trophy, ShieldAlert,
  User, Calendar, FileDigit, Users, BadgeInfo,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMatterQueryKey, getGetMatterTimelineQueryKey } from "@workspace/api-client-react";

// ── Stage sequences ────────────────────────────────────────────────────────

type StageConfig = { id: string; label: string; icon: React.ElementType };

const MINING_STAGES: StageConfig[] = [
  { id: "intake",            label: "Intake",            icon: FileSignature },
  { id: "due_diligence",     label: "Due Diligence",     icon: Search },
  { id: "engagement",        label: "Engagement",        icon: Briefcase },
  { id: "regulatory_filing", label: "Regulatory Filing", icon: Landmark },
  { id: "approval_tracking", label: "Approval Tracking", icon: FileText },
  { id: "fulfilment",        label: "Fulfilment",        icon: CheckCircle2 },
  { id: "closed",            label: "Closed",            icon: ShieldAlert },
];

const MEDIATION_STAGES: StageConfig[] = [
  { id: "intake",        label: "Intake",            icon: FileSignature },
  { id: "conflict_check",label: "Conflict Check",    icon: Search },
  { id: "appointment",   label: "Appointment",       icon: User },
  { id: "pre_mediation", label: "Pre-Mediation",     icon: FileSearch },
  { id: "session",       label: "Mediation Session", icon: Scale },
  { id: "settlement",    label: "Settlement",        icon: HandshakeIcon },
  { id: "fulfilment",    label: "Fulfilment",        icon: CheckCircle2 },
  { id: "closed",        label: "Closed",            icon: ShieldAlert },
];

const ARBITRATION_STAGES: StageConfig[] = [
  { id: "intake",         label: "Intake",       icon: FileSignature },
  { id: "conflict_check", label: "Conflict Check",icon: Search },
  { id: "appointment",    label: "Appointment",  icon: User },
  { id: "pleadings",      label: "Pleadings",    icon: FileText },
  { id: "hearing",        label: "Hearing",      icon: Gavel },
  { id: "award",          label: "Award",        icon: Trophy },
  { id: "enforcement",    label: "Enforcement",  icon: ShieldAlert },
  { id: "closed",         label: "Closed",       icon: CheckCircle2 },
];

const GENERAL_STAGES: StageConfig[] = [
  { id: "intake",     label: "Intake",     icon: FileSignature },
  { id: "due_diligence", label: "Due Diligence", icon: Search },
  { id: "engagement", label: "Engagement", icon: Briefcase },
  { id: "fulfilment", label: "Fulfilment", icon: CheckCircle2 },
  { id: "closed",     label: "Closed",     icon: ShieldAlert },
];

function getStages(category: string): StageConfig[] {
  switch (category) {
    case "mediation":   return MEDIATION_STAGES;
    case "arbitration": return ARBITRATION_STAGES;
    case "general":     return GENERAL_STAGES;
    default:            return MINING_STAGES;
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────

function fmt(v?: string | null) { return v?.replace(/_/g, " ") ?? "-"; }

function formatCurrency(value?: string | null, currency?: string | null) {
  if (!value) return "-";
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency ?? "NGN",
      maximumFractionDigits: 0,
    }).format(Number(value));
  } catch {
    return `${currency ?? "NGN"} ${value}`;
  }
}

// ── Component ──────────────────────────────────────────────────────────────

export default function MatterDetail() {
  const { id } = useParams();
  const matterId = Number(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: matter, isLoading: isLoadingMatter }   = useGetMatter(matterId);
  const { data: timeline, isLoading: isLoadingTimeline } = useGetMatterTimeline(matterId);
  const { data: tasks, isLoading: isLoadingTasks }       = useGetMatterTasks(matterId);
  const { data: filings, isLoading: isLoadingFilings }   = useGetMatterFilings(matterId);

  const advanceStage = useAdvanceMatterStage();

  const handleAdvanceStage = () => {
    advanceStage.mutate(
      { id: matterId, data: { notes: "Advanced from UI" } },
      {
        onSuccess: (updatedMatter) => {
          queryClient.invalidateQueries({ queryKey: getGetMatterQueryKey(matterId) });
          queryClient.invalidateQueries({ queryKey: getGetMatterTimelineQueryKey(matterId) });
          toast({
            title: "Stage Advanced",
            description: `Matter is now in ${fmt(updatedMatter.stage)} stage.`,
          });
        },
      }
    );
  };

  if (isLoadingMatter) {
    return <div className="space-y-6"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }
  if (!matter) {
    return <div className="text-center py-12 text-muted-foreground">Matter not found.</div>;
  }

  const category = matter.matterCategory ?? "mining";
  const isADR    = category === "mediation" || category === "arbitration";
  const stages   = getStages(category);
  const currentStageIndex = stages.findIndex((s) => s.id === matter.stage);

  // Category badge colour
  const categoryBadge =
    category === "mediation"   ? "bg-blue-50 text-blue-700 border-blue-200" :
    category === "arbitration" ? "bg-purple-50 text-purple-700 border-purple-200" :
    category === "mining"      ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
    "bg-slate-50 text-slate-700 border-slate-200";

  // Tab count: ADR matters show Parties tab instead of Regulatory Filings tab
  const tabGridCols = isADR ? "grid-cols-4" : "grid-cols-4";

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">

      {/* ── Header ── */}
      <div className="bg-card border rounded-lg shadow-sm p-6 relative overflow-hidden">
        <div className={`absolute top-0 left-0 w-1.5 h-full ${
          category === "mediation" ? "bg-blue-500" :
          category === "arbitration" ? "bg-purple-600" :
          "bg-primary"
        }`} />

        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <Link href="/matters" className="text-muted-foreground hover:text-primary transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Badge variant="outline" className={`text-[10px] uppercase font-bold tracking-wider ${categoryBadge}`}>
                {category === "mediation" ? "Mediation" :
                 category === "arbitration" ? "Arbitration" :
                 fmt(matter.matterType)}
              </Badge>
              {matter.priority === "urgent" && (
                <Badge variant="destructive" className="text-[10px] uppercase">Urgent</Badge>
              )}
              {matter.priority === "high" && (
                <Badge variant="outline" className="text-[10px] uppercase text-orange-600 border-orange-200 bg-orange-50">
                  High Priority
                </Badge>
              )}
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

              {isADR ? (
                matter.adrInstitution && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Scale className="w-4 h-4" />
                    <span>{matter.adrInstitution}</span>
                  </div>
                )
              ) : (
                (matter.mineralType || matter.licenseType) && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <FileDigit className="w-4 h-4" />
                    <span className="capitalize">
                      {matter.mineralType ? fmt(matter.mineralType) : ""}
                      {matter.mineralType && matter.licenseType ? " • " : ""}
                      {matter.licenseType ? fmt(matter.licenseType) : ""}
                    </span>
                  </div>
                )
              )}

              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>Opened {matter.openedAt ? format(new Date(matter.openedAt), "MMM d, yyyy") : "-"}</span>
              </div>
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-end gap-3">
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Lead Attorney</p>
              <p className="text-sm font-medium text-foreground">{matter.leadAttorneyName || "Unassigned"}</p>
            </div>
            <Button
              onClick={handleAdvanceStage}
              disabled={matter.stage === "closed" || advanceStage.isPending}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Advance Stage
            </Button>
          </div>
        </div>
      </div>

      {/* ── Stage Progress ── */}
      <div className="bg-card border rounded-lg shadow-sm p-6 overflow-x-auto">
        <div style={{ minWidth: `${stages.length * 100}px` }}>
          <div className="flex justify-between items-center relative">
            <div className="absolute top-4 left-4 right-4 h-1 bg-muted rounded" />
            <div
              className={`absolute top-4 left-4 h-1 rounded transition-all duration-500 ease-in-out ${
                category === "mediation" ? "bg-blue-500" :
                category === "arbitration" ? "bg-purple-600" :
                "bg-primary"
              }`}
              style={{
                width: currentStageIndex <= 0
                  ? "0px"
                  : `calc(${(currentStageIndex / (stages.length - 1)) * 100}% - 32px)`,
              }}
            />

            {stages.map((stage, idx) => {
              const isPast    = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              const Icon      = stage.icon;
              const activeColor =
                category === "mediation"   ? "bg-blue-500 border-blue-500 text-white" :
                category === "arbitration" ? "bg-purple-600 border-purple-600 text-white" :
                "bg-primary border-primary text-primary-foreground";
              const currentRing =
                category === "mediation"   ? "border-blue-500 text-blue-500 ring-blue-500/20" :
                category === "arbitration" ? "border-purple-600 text-purple-600 ring-purple-600/20" :
                "border-primary text-primary ring-primary/20";

              return (
                <div key={stage.id} className="relative z-10 flex flex-col items-center gap-2 w-24">
                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${
                    isPast    ? activeColor :
                    isCurrent ? `bg-white ${currentRing} ring-4` :
                    "bg-white border-border text-muted-foreground"
                  }`}>
                    {isPast ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider text-center leading-tight ${
                    isCurrent ?
                      (category === "mediation" ? "text-blue-600" :
                       category === "arbitration" ? "text-purple-700" : "text-primary") :
                    isPast ? "text-foreground/70" : "text-muted-foreground"
                  }`}>
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Content Tabs ── */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className={`grid w-full ${tabGridCols} lg:w-auto lg:inline-grid mb-6`}>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          {isADR
            ? <TabsTrigger value="parties">Parties</TabsTrigger>
            : <TabsTrigger value="filings">Regulatory Filings</TabsTrigger>
          }
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        {/* ── Overview tab ── */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {isADR ? (
              /* ADR overview: dispute summary + institution details */
              <>
                <div className="bg-card border rounded-lg p-6 shadow-sm">
                  <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Dispute Details</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Dispute Value</p>
                      <p className="text-sm font-medium font-mono">
                        {formatCurrency(matter.disputeValue, matter.disputeCurrency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Seat / Venue</p>
                      <p className="text-sm font-medium">{matter.seat || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Governing Law</p>
                      <p className="text-sm font-medium">{matter.governingLaw || "-"}</p>
                    </div>
                    {matter.adrRules && (
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Applicable Rules</p>
                        <p className="text-sm font-medium">{matter.adrRules}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-card border rounded-lg p-6 shadow-sm">
                  <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Scope Description</h3>
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {matter.description || <span className="text-muted-foreground italic">No description provided.</span>}
                  </p>
                </div>
              </>
            ) : (
              /* Mining overview: geography + scope */
              <>
                <div className="bg-card border rounded-lg p-6 shadow-sm">
                  <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Location & Geography</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">State / LGA</p>
                      <p className="text-sm font-medium">
                        {matter.state || "-"} {matter.localGovernment ? `/ ${matter.localGovernment}` : ""}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Cadastral Coordinates / Area</p>
                      <p className="text-sm font-medium font-mono bg-muted/50 px-2 py-1 rounded inline-block">
                        {matter.coordinateArea || "Not specified"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-card border rounded-lg p-6 shadow-sm">
                  <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Scope Description</h3>
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {matter.description || <span className="text-muted-foreground italic">No description provided.</span>}
                  </p>
                </div>
              </>
            )}
          </div>
        </TabsContent>

        {/* ── Tasks tab ── */}
        <TabsContent value="tasks">
          <div className="bg-card border rounded-lg shadow-sm">
            <div className="p-4 border-b bg-muted/30 flex justify-between items-center">
              <h3 className="font-serif font-semibold text-lg">Tasks & Deliverables</h3>
              <Button size="sm" variant="outline" className="bg-card">Add Task</Button>
            </div>
            <div className="p-0 divide-y divide-border">
              {isLoadingTasks ? (
                <div className="p-6 text-center"><Skeleton className="h-10 w-full" /></div>
              ) : tasks?.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm">No tasks added to this matter yet.</div>
              ) : (
                tasks?.map((task) => (
                  <div key={task.id} className="p-4 flex items-start justify-between hover:bg-muted/20">
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 w-4 h-4 rounded-full border flex-shrink-0 ${
                        task.status === "completed" ? "bg-green-500 border-green-500" : "border-border"
                      }`} />
                      <div>
                        <p className={`text-sm font-medium ${
                          task.status === "completed" ? "line-through text-muted-foreground" : "text-foreground"
                        }`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          {task.dueDate && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {format(new Date(task.dueDate), "MMM d")}
                            </span>
                          )}
                          {task.assigneeName && <span>{task.assigneeName}</span>}
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[10px] uppercase ${
                      task.priority === "urgent" ? "text-red-600 bg-red-50" :
                      task.priority === "high"   ? "text-orange-600 bg-orange-50" : "bg-muted/50"
                    }`}>
                      {task.priority}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── Parties tab (ADR only) ── */}
        {isADR && (
          <TabsContent value="parties" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Claimant card */}
              <div className="bg-card border rounded-lg p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                  <Users className="w-4 h-4 text-primary" />
                  <h3 className="font-serif font-semibold text-lg">Claimant / Applicant</h3>
                </div>
                <p className="text-base font-medium text-foreground">
                  {matter.claimantName || <span className="text-muted-foreground italic">Not specified</span>}
                </p>
              </div>

              {/* Respondent card */}
              <div className="bg-card border rounded-lg p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-serif font-semibold text-lg">Respondent / Defendant</h3>
                </div>
                <p className="text-base font-medium text-foreground">
                  {matter.respondentName || <span className="text-muted-foreground italic">Not specified</span>}
                </p>
              </div>
            </div>

            {/* Dispute & institution details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-card border rounded-lg p-5 shadow-sm space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Dispute Value</p>
                <p className="text-xl font-mono font-bold text-foreground">
                  {formatCurrency(matter.disputeValue, matter.disputeCurrency)}
                </p>
              </div>
              <div className="bg-card border rounded-lg p-5 shadow-sm space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Seat of {category === "arbitration" ? "Arbitration" : "Mediation"}</p>
                <p className="text-base font-medium text-foreground">{matter.seat || "-"}</p>
              </div>
              <div className="bg-card border rounded-lg p-5 shadow-sm space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Governing Law</p>
                <p className="text-base font-medium text-foreground">{matter.governingLaw || "-"}</p>
              </div>
            </div>

            <div className="bg-card border rounded-lg p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                <BadgeInfo className="w-4 h-4 text-primary" />
                <h3 className="font-serif font-semibold text-lg">Institution & Rules</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Institution</p>
                  <p className="text-sm font-medium">{matter.adrInstitution || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Applicable Rules</p>
                  <p className="text-sm font-medium">{matter.adrRules || "-"}</p>
                </div>
              </div>
            </div>
          </TabsContent>
        )}

        {/* ── Regulatory Filings tab (Mining only) ── */}
        {!isADR && (
          <TabsContent value="filings">
            <div className="bg-card border rounded-lg shadow-sm">
              <div className="p-4 border-b bg-muted/30 flex justify-between items-center">
                <h3 className="font-serif font-semibold text-lg">Regulatory Filings</h3>
                <Button size="sm" variant="outline" className="bg-card">Record Filing</Button>
              </div>
              <div className="p-0">
                {isLoadingFilings ? (
                  <div className="p-6"><Skeleton className="h-20 w-full" /></div>
                ) : filings?.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground text-sm">No filings recorded for this matter.</div>
                ) : (
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted/30 border-b text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                      <tr>
                        <th className="px-6 py-3">Filing Type / Agency</th>
                        <th className="px-6 py-3">Ref Number</th>
                        <th className="px-6 py-3">Date Filed</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filings?.map((filing) => (
                        <tr key={filing.id} className="hover:bg-muted/10">
                          <td className="px-6 py-4">
                            <p className="font-medium text-foreground capitalize">{fmt(filing.filingType)}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{filing.agency}</p>
                          </td>
                          <td className="px-6 py-4 font-mono text-xs">{filing.referenceNumber || "-"}</td>
                          <td className="px-6 py-4 text-muted-foreground text-xs">
                            {filing.filedAt ? format(new Date(filing.filedAt), "MMM d, yyyy") : "-"}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="outline" className="text-[10px] uppercase bg-muted/50 capitalize">
                              {fmt(filing.status)}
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
        )}

        {/* ── Timeline tab ── */}
        <TabsContent value="timeline">
          <div className="bg-card border rounded-lg shadow-sm p-6">
            <h3 className="font-serif font-semibold text-lg mb-6">Activity Timeline</h3>
            {isLoadingTimeline ? (
              <div className="space-y-4"><Skeleton className="h-10 w-full" /></div>
            ) : timeline?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity recorded.</p>
            ) : (
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-border">
                {timeline?.map((log) => (
                  <div key={log.id} className="relative flex items-start gap-4 pl-12">
                    <div className="absolute left-0 w-10 h-10 rounded-full border-4 border-background bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-sm z-10">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                    <div className="flex-1 bg-card border border-border p-4 rounded-lg shadow-sm">
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10">
                          {fmt(log.action)}
                        </Badge>
                        <time className="text-xs font-medium text-muted-foreground">
                          {format(new Date(log.createdAt), "MMM d, h:mm a")}
                        </time>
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
