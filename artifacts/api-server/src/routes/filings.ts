import { Router, type IRouter } from "express";
import { currentUser } from "../middlewares/auth";
import { datesToStrings } from "../lib/dates";
import { eq } from "drizzle-orm";
import { db, regulatoryFilingsTable, activityLogsTable } from "@workspace/db";
import {
  GetMatterFilingsParams,
  GetMatterFilingsResponse,
  CreateFilingParams,
  CreateFilingBody,
  CreateFilingResponse,
  UpdateFilingParams,
  UpdateFilingBody,
  UpdateFilingResponse,
  DeleteFilingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/matters/:id/filings", async (req, res): Promise<void> => {
  const params = GetMatterFilingsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const filings = await db
    .select()
    .from(regulatoryFilingsTable)
    .where(eq(regulatoryFilingsTable.matterId, params.data.id))
    .orderBy(regulatoryFilingsTable.createdAt);
  res.json(GetMatterFilingsResponse.parse(filings));
});

router.post("/matters/:id/filings", async (req, res): Promise<void> => {
  const params = CreateFilingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateFilingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [filing] = await db.insert(regulatoryFilingsTable).values({
    ...datesToStrings(parsed.data),
    matterId: params.data.id,
    status: parsed.data.status ?? "draft",
  }).returning();
  await db.insert(activityLogsTable).values({
    matterId: params.data.id,
    action: "filing_submitted",
    description: `Regulatory filing created: ${filing.filingType} with ${filing.agency}`,
    performedBy: currentUser(res).name,
  });
  res.status(201).json(CreateFilingResponse.parse(filing));
});

router.patch("/filings/:id", async (req, res): Promise<void> => {
  const params = UpdateFilingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateFilingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [filing] = await db
    .update(regulatoryFilingsTable)
    .set(datesToStrings(parsed.data))
    .where(eq(regulatoryFilingsTable.id, params.data.id))
    .returning();
  if (!filing) {
    res.status(404).json({ error: "Filing not found" });
    return;
  }
  if (parsed.data.status === "approved") {
    await db.insert(activityLogsTable).values({
      matterId: filing.matterId,
      action: "filing_approved",
      description: `Filing approved by ${filing.agency}: ${filing.filingType}`,
      performedBy: currentUser(res).name,
    });
  }
  res.json(UpdateFilingResponse.parse(filing));
});

router.delete("/filings/:id", async (req, res): Promise<void> => {
  const params = DeleteFilingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(regulatoryFilingsTable).where(eq(regulatoryFilingsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Filing not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
