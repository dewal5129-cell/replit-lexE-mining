import { Router, type IRouter } from "express";
import { currentUser } from "../middlewares/auth";
import { datesToStrings } from "../lib/dates";
import { eq, and } from "drizzle-orm";
import { db, mattersTable, clientsTable, teamMembersTable, activityLogsTable } from "@workspace/db";
import {
  ListMattersQueryParams,
  ListMattersResponse,
  CreateMatterBody,
  CreateMatterResponse,
  GetMatterParams,
  GetMatterResponse,
  UpdateMatterParams,
  UpdateMatterBody,
  UpdateMatterResponse,
  DeleteMatterParams,
  AdvanceMatterStageParams,
  AdvanceMatterStageBody,
  AdvanceMatterStageResponse,
  GetMatterTimelineParams,
  GetMatterTimelineResponse,
} from "@workspace/api-zod";

// ── Stage sequences per practice category ────────────────────────────────────

const MINING_STAGES = [
  "intake",
  "due_diligence",
  "engagement",
  "regulatory_filing",
  "approval_tracking",
  "fulfilment",
  "closed",
];

const MEDIATION_STAGES = [
  "intake",
  "conflict_check",
  "appointment",
  "pre_mediation",
  "session",
  "settlement",
  "fulfilment",
  "closed",
];

const ARBITRATION_STAGES = [
  "intake",
  "conflict_check",
  "appointment",
  "pleadings",
  "hearing",
  "award",
  "enforcement",
  "closed",
];

const GENERAL_STAGES = [
  "intake",
  "due_diligence",
  "engagement",
  "fulfilment",
  "closed",
];

function getStages(matterCategory: string): string[] {
  switch (matterCategory) {
    case "mediation":    return MEDIATION_STAGES;
    case "arbitration":  return ARBITRATION_STAGES;
    case "general":      return GENERAL_STAGES;
    default:             return MINING_STAGES; // mining
  }
}

const STAGE_LABELS: Record<string, string> = {
  // Mining
  intake:             "Intake",
  due_diligence:      "Due Diligence",
  engagement:         "Engagement",
  regulatory_filing:  "Regulatory Filing",
  approval_tracking:  "Approval Tracking",
  fulfilment:         "Fulfilment",
  closed:             "Closed",
  // ADR (mediation & arbitration)
  conflict_check:     "Conflict Check",
  appointment:        "Appointment",
  // Mediation
  pre_mediation:      "Pre-Mediation",
  session:            "Mediation Session",
  settlement:         "Settlement",
  // Arbitration
  pleadings:          "Pleadings",
  hearing:            "Hearing",
  award:              "Award",
  enforcement:        "Enforcement",
};

// ── Helper ────────────────────────────────────────────────────────────────────

const router: IRouter = Router();

// Every matter has an opening date. The generated schema coerces null to
// 1 January 1970, so null has to be rejected before the body is parsed.
const OPENED_AT_NULL_ERROR = "openedAt cannot be null; leave it out instead";

async function enrichMatter(matter: typeof mattersTable.$inferSelect) {
  const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, matter.clientId));
  let leadAttorneyName: string | null = null;
  if (matter.leadAttorneyId) {
    const [atty] = await db.select().from(teamMembersTable).where(eq(teamMembersTable.id, matter.leadAttorneyId));
    leadAttorneyName = atty?.name ?? null;
  }
  return { ...matter, clientName: client?.name ?? null, leadAttorneyName };
}

// ── Routes ────────────────────────────────────────────────────────────────────

router.get("/matters", async (req, res): Promise<void> => {
  const query = ListMattersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const conditions = [];
  if (query.data.stage)    conditions.push(eq(mattersTable.stage, query.data.stage));
  if (query.data.status)   conditions.push(eq(mattersTable.status, query.data.status));
  if (query.data.clientId) conditions.push(eq(mattersTable.clientId, query.data.clientId));

  const matters = conditions.length
    ? await db.select().from(mattersTable).where(and(...conditions)).orderBy(mattersTable.createdAt)
    : await db.select().from(mattersTable).orderBy(mattersTable.createdAt);

  const clients = await db.select().from(clientsTable);
  const team    = await db.select().from(teamMembersTable);
  const clientMap = new Map(clients.map((c) => [c.id, c.name]));
  const teamMap   = new Map(team.map((t) => [t.id, t.name]));

  const enriched = matters.map((m) => ({
    ...m,
    clientName:      clientMap.get(m.clientId) ?? null,
    leadAttorneyName: m.leadAttorneyId ? (teamMap.get(m.leadAttorneyId) ?? null) : null,
  }));
  res.json(ListMattersResponse.parse(enriched));
});

router.post("/matters", async (req, res): Promise<void> => {
  if (req.body?.openedAt === null) {
    res.status(400).json({ error: OPENED_AT_NULL_ERROR });
    return;
  }
  const parsed = CreateMatterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const category = parsed.data.matterCategory ?? "mining";
  const [matter] = await db.insert(mattersTable).values({
    ...datesToStrings(parsed.data),
    matterCategory: category,
    stage:    parsed.data.stage    ?? "intake",
    status:   parsed.data.status   ?? "active",
    priority: parsed.data.priority ?? "medium",
    openedAt: datesToStrings(parsed.data).openedAt ?? new Date().toISOString().split("T")[0],
  }).returning();

  await db.insert(activityLogsTable).values({
    matterId:    matter.id,
    action:      "stage_advanced",
    description: `Matter created and moved to Intake stage`,
    performedBy: currentUser(res).name,
  });
  const enriched = await enrichMatter(matter);
  res.status(201).json(CreateMatterResponse.parse(enriched));
});

router.get("/matters/:id", async (req, res): Promise<void> => {
  const params = GetMatterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [matter] = await db.select().from(mattersTable).where(eq(mattersTable.id, params.data.id));
  if (!matter) {
    res.status(404).json({ error: "Matter not found" });
    return;
  }
  const enriched = await enrichMatter(matter);
  res.json(GetMatterResponse.parse(enriched));
});

router.patch("/matters/:id", async (req, res): Promise<void> => {
  const params = UpdateMatterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (req.body?.openedAt === null) {
    res.status(400).json({ error: OPENED_AT_NULL_ERROR });
    return;
  }
  const parsed = UpdateMatterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [matter] = await db
    .update(mattersTable)
    .set(datesToStrings(parsed.data))
    .where(eq(mattersTable.id, params.data.id))
    .returning();
  if (!matter) {
    res.status(404).json({ error: "Matter not found" });
    return;
  }
  const enriched = await enrichMatter(matter);
  res.json(UpdateMatterResponse.parse(enriched));
});

router.delete("/matters/:id", async (req, res): Promise<void> => {
  const params = DeleteMatterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(mattersTable).where(eq(mattersTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Matter not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/matters/:id/advance-stage", async (req, res): Promise<void> => {
  const params = AdvanceMatterStageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = AdvanceMatterStageBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [matter] = await db.select().from(mattersTable).where(eq(mattersTable.id, params.data.id));
  if (!matter) {
    res.status(404).json({ error: "Matter not found" });
    return;
  }

  const stages = getStages(matter.matterCategory ?? "mining");
  const currentIdx = stages.indexOf(matter.stage);
  if (currentIdx === -1 || currentIdx >= stages.length - 1) {
    res.status(400).json({ error: "Matter is already at the final stage" });
    return;
  }

  const nextStage = stages[currentIdx + 1];
  const updateData: Partial<typeof mattersTable.$inferSelect> = { stage: nextStage };
  if (nextStage === "closed") {
    updateData.status   = "closed";
    updateData.closedAt = new Date();
  }
  const [updated] = await db
    .update(mattersTable)
    .set(updateData)
    .where(eq(mattersTable.id, params.data.id))
    .returning();

  const label = STAGE_LABELS[nextStage] ?? nextStage;
  await db.insert(activityLogsTable).values({
    matterId:    params.data.id,
    action:      "stage_advanced",
    description: body.data.notes
      ? `Advanced to ${label}: ${body.data.notes}`
      : `Advanced to ${label}`,
    performedBy: currentUser(res).name,
  });

  const enriched = await enrichMatter(updated);
  res.json(AdvanceMatterStageResponse.parse(enriched));
});

router.get("/matters/:id/timeline", async (req, res): Promise<void> => {
  const params = GetMatterTimelineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const logs = await db
    .select()
    .from(activityLogsTable)
    .where(eq(activityLogsTable.matterId, params.data.id))
    .orderBy(activityLogsTable.createdAt);
  const [matter] = await db.select().from(mattersTable).where(eq(mattersTable.id, params.data.id));
  const enriched = logs.map((l) => ({ ...l, matterTitle: matter?.title ?? null }));
  res.json(GetMatterTimelineResponse.parse(enriched));
});

export default router;
