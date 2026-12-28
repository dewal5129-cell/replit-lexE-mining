import { Router, type IRouter } from "express";
import { db, activityLogsTable } from "@workspace/db";
import {
  CreateActivityLogParams,
  CreateActivityLogBody,
  CreateActivityLogResponse,
} from "@workspace/api-zod";
import { currentUser } from "../middlewares/auth";

const router: IRouter = Router();

router.post("/matters/:id/activity", async (req, res): Promise<void> => {
  const params = CreateActivityLogParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateActivityLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [log] = await db.insert(activityLogsTable).values({
    ...parsed.data,
    matterId: params.data.id,
    performedBy: currentUser(res).name,
  }).returning();
  res.status(201).json(CreateActivityLogResponse.parse({ ...log, matterTitle: null }));
});

export default router;
