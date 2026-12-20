import { Router, type IRouter } from "express";
import { eq, and, gte, lte, lt, desc } from "drizzle-orm";
import {
  db,
  clientsTable,
  mattersTable,
  tasksTable,
  regulatoryFilingsTable,
  activityLogsTable,
  teamMembersTable,
} from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetDashboardPipelineResponse,
  GetDashboardRecentActivityQueryParams,
  GetDashboardRecentActivityResponse,
  GetDashboardUpcomingDeadlinesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const STAGE_LABELS: Record<string, string> = {
  intake: "Intake",
  due_diligence: "Due Diligence",
  engagement: "Engagement",
  regulatory_filing: "Regulatory Filing",
  approval_tracking: "Approval Tracking",
  fulfilment: "Fulfilment",
  closed: "Closed",
};

const ALL_STAGES = [
  "intake",
  "due_diligence",
  "engagement",
  "regulatory_filing",
  "approval_tracking",
  "fulfilment",
  "closed",
];

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [clients, matters, tasks, filings] = await Promise.all([
    db.select().from(clientsTable),
    db.select().from(mattersTable),
    db.select().from(tasksTable),
    db.select().from(regulatoryFilingsTable),
  ]);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const today = now.toISOString().split("T")[0];

  const activeMatters = matters.filter((m) => m.status === "active").length;
  const overdueTasksCount = tasks.filter(
    (t) => t.status !== "completed" && t.dueDate != null && t.dueDate < today
  ).length;
  const pendingFilingsCount = filings.filter(
    (f) => f.status === "submitted" || f.status === "pending_response"
  ).length;
  const mattersClosedThisMonth = matters.filter(
    (m) => m.closedAt && new Date(m.closedAt) >= startOfMonth
  ).length;

  // Mineral type breakdown
  const mineralCounts: Record<string, number> = {};
  for (const m of matters) {
    const mineral = m.mineralType ?? "Unspecified";
    mineralCounts[mineral] = (mineralCounts[mineral] ?? 0) + 1;
  }
  const mattersByMineralType = Object.entries(mineralCounts).map(([label, count]) => ({ label, count }));

  // License type breakdown
  const licenseCounts: Record<string, number> = {};
  for (const m of matters) {
    const license = m.licenseType ?? "Unspecified";
    licenseCounts[license] = (licenseCounts[license] ?? 0) + 1;
  }
  const mattersByLicenseType = Object.entries(licenseCounts).map(([label, count]) => ({ label, count }));

  const summary = {
    totalClients: clients.length,
    totalMatters: matters.length,
    activeMatters,
    overdueTasksCount,
    pendingFilingsCount,
    mattersClosedThisMonth,
    mattersByMineralType,
    mattersByLicenseType,
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

router.get("/dashboard/pipeline", async (_req, res): Promise<void> => {
  const [matters, clients, team] = await Promise.all([
    db.select().from(mattersTable).orderBy(mattersTable.createdAt),
    db.select().from(clientsTable),
    db.select().from(teamMembersTable),
  ]);

  const clientMap = new Map(clients.map((c) => [c.id, c.name]));
  const teamMap = new Map(team.map((t) => [t.id, t.name]));

  const enrichedMatters = matters.map((m) => ({
    ...m,
    clientName: clientMap.get(m.clientId) ?? null,
    leadAttorneyName: m.leadAttorneyId ? (teamMap.get(m.leadAttorneyId) ?? null) : null,
  }));

  const stageMap = new Map<string, typeof enrichedMatters>();
  for (const stage of ALL_STAGES) {
    stageMap.set(stage, []);
  }
  for (const m of enrichedMatters) {
    const bucket = stageMap.get(m.stage);
    if (bucket) bucket.push(m);
    else stageMap.set(m.stage, [m]);
  }

  const pipeline = ALL_STAGES.map((stage) => ({
    stage,
    label: STAGE_LABELS[stage] ?? stage,
    count: stageMap.get(stage)?.length ?? 0,
    matters: stageMap.get(stage) ?? [],
  }));

  res.json(GetDashboardPipelineResponse.parse(pipeline));
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const query = GetDashboardRecentActivityQueryParams.safeParse(req.query);
  const limit = query.success && query.data.limit ? Number(query.data.limit) : 20;

  const logs = await db
    .select()
    .from(activityLogsTable)
    .orderBy(desc(activityLogsTable.createdAt))
    .limit(limit);

  const matterIds = [...new Set(logs.map((l) => l.matterId))];
  const matterTitles = matterIds.length
    ? await db.select().from(mattersTable)
    : [];
  const titleMap = new Map(matterTitles.map((m) => [m.id, m.title]));

  const enriched = logs.map((l) => ({ ...l, matterTitle: titleMap.get(l.matterId) ?? null }));
  res.json(GetDashboardRecentActivityResponse.parse(enriched));
});

router.get("/dashboard/upcoming-deadlines", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const twoWeeks = new Date();
  twoWeeks.setDate(twoWeeks.getDate() + 14);
  const twoWeeksStr = twoWeeks.toISOString().split("T")[0];

  const [tasks, filings, team] = await Promise.all([
    db.select().from(tasksTable),
    db.select().from(regulatoryFilingsTable),
    db.select().from(teamMembersTable),
  ]);

  const teamMap = new Map(team.map((t) => [t.id, t.name]));

  const upcomingTasks = tasks
    .filter(
      (t) =>
        t.status !== "completed" &&
        t.dueDate != null &&
        t.dueDate >= today &&
        t.dueDate <= twoWeeksStr
    )
    .map((t) => ({
      ...t,
      assigneeName: t.assigneeId ? (teamMap.get(t.assigneeId) ?? null) : null,
    }))
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  const upcomingFilings = filings
    .filter(
      (f) =>
        f.status !== "approved" &&
        f.status !== "rejected" &&
        f.expectedResponseDate != null &&
        f.expectedResponseDate >= today &&
        f.expectedResponseDate <= twoWeeksStr
    )
    .sort((a, b) =>
      (a.expectedResponseDate ?? "").localeCompare(b.expectedResponseDate ?? "")
    );

  res.json(
    GetDashboardUpcomingDeadlinesResponse.parse({
      tasks: upcomingTasks,
      filings: upcomingFilings,
    })
  );
});

export default router;
