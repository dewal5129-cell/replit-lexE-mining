import { Router, type IRouter } from "express";
import { currentUser } from "../middlewares/auth";
import { datesToStrings } from "../lib/dates";
import { eq } from "drizzle-orm";
import { db, milestonesTable, activityLogsTable } from "@workspace/db";
import {
  GetMatterMilestonesParams,
  GetMatterMilestonesResponse,
  CreateMilestoneParams,
  CreateMilestoneBody,
  CreateMilestoneResponse,
  UpdateMilestoneParams,
  UpdateMilestoneBody,
  UpdateMilestoneResponse,
  DeleteMilestoneParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/matters/:id/milestones", async (req, res): Promise<void> => {
  const params = GetMatterMilestonesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const milestones = await db.select().from(milestonesTable).where(eq(milestonesTable.matterId, params.data.id)).orderBy(milestonesTable.dueDate);
  res.json(GetMatterMilestonesResponse.parse(milestones));
});

router.post("/matters/:id/milestones", async (req, res): Promise<void> => {
  const params = CreateMilestoneParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateMilestoneBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [milestone] = await db.insert(milestonesTable).values({
    ...datesToStrings(parsed.data),
    matterId: params.data.id,
    status: parsed.data.status ?? "pending",
  }).returning();
  res.status(201).json(CreateMilestoneResponse.parse(milestone));
});

router.patch("/milestones/:id", async (req, res): Promise<void> => {
  const params = UpdateMilestoneParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateMilestoneBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData = { ...parsed.data } as Record<string, unknown>;
  if (parsed.data.status === "achieved" && !parsed.data.completedAt) {
    updateData.completedAt = new Date();
  }
  const [milestone] = await db
    .update(milestonesTable)
    .set(updateData)
    .where(eq(milestonesTable.id, params.data.id))
    .returning();
  if (!milestone) {
    res.status(404).json({ error: "Milestone not found" });
    return;
  }
  if (parsed.data.status === "achieved") {
    await db.insert(activityLogsTable).values({
      matterId: milestone.matterId,
      action: "milestone_achieved",
      description: `Milestone achieved: ${milestone.title}`,
      performedBy: currentUser(res).name,
    });
  }
  res.json(UpdateMilestoneResponse.parse(milestone));
});

router.delete("/milestones/:id", async (req, res): Promise<void> => {
  const params = DeleteMilestoneParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(milestonesTable).where(eq(milestonesTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Milestone not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
