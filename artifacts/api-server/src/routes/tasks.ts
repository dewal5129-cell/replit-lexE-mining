import { Router, type IRouter } from "express";
import { currentUser } from "../middlewares/auth";
import { datesToStrings } from "../lib/dates";
import { eq } from "drizzle-orm";
import { db, tasksTable, teamMembersTable, activityLogsTable } from "@workspace/db";
import {
  GetMatterTasksParams,
  GetMatterTasksResponse,
  CreateTaskParams,
  CreateTaskBody,
  CreateTaskResponse,
  UpdateTaskParams,
  UpdateTaskBody,
  UpdateTaskResponse,
  DeleteTaskParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/matters/:id/tasks", async (req, res): Promise<void> => {
  const params = GetMatterTasksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const tasks = await db.select().from(tasksTable).where(eq(tasksTable.matterId, params.data.id)).orderBy(tasksTable.createdAt);
  const team = await db.select().from(teamMembersTable);
  const teamMap = new Map(team.map((t) => [t.id, t.name]));
  const enriched = tasks.map((t) => ({
    ...t,
    assigneeName: t.assigneeId ? (teamMap.get(t.assigneeId) ?? null) : null,
  }));
  res.json(GetMatterTasksResponse.parse(enriched));
});

router.post("/matters/:id/tasks", async (req, res): Promise<void> => {
  const params = CreateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.insert(tasksTable).values({
    ...datesToStrings(parsed.data),
    matterId: params.data.id,
    status: parsed.data.status ?? "pending",
    priority: parsed.data.priority ?? "medium",
  }).returning();
  await db.insert(activityLogsTable).values({
    matterId: params.data.id,
    action: "task_created",
    description: `Task created: ${task.title}`,
    performedBy: currentUser(res).name,
  });
  const team = await db.select().from(teamMembersTable);
  const teamMap = new Map(team.map((t) => [t.id, t.name]));
  const enriched = { ...task, assigneeName: task.assigneeId ? (teamMap.get(task.assigneeId) ?? null) : null };
  res.status(201).json(CreateTaskResponse.parse(enriched));
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData = { ...parsed.data } as Record<string, unknown>;
  if (parsed.data.status === "completed" && !parsed.data.completedAt) {
    updateData.completedAt = new Date();
  }
  const [task] = await db
    .update(tasksTable)
    .set(updateData)
    .where(eq(tasksTable.id, params.data.id))
    .returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  if (parsed.data.status === "completed") {
    await db.insert(activityLogsTable).values({
      matterId: task.matterId,
      action: "task_completed",
      description: `Task completed: ${task.title}`,
      performedBy: currentUser(res).name,
    });
  }
  const team = await db.select().from(teamMembersTable);
  const teamMap = new Map(team.map((t) => [t.id, t.name]));
  const enriched = { ...task, assigneeName: task.assigneeId ? (teamMap.get(task.assigneeId) ?? null) : null };
  res.json(UpdateTaskResponse.parse(enriched));
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(tasksTable).where(eq(tasksTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
