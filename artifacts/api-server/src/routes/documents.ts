import { Router, type IRouter } from "express";
import { currentUser } from "../middlewares/auth";
import { eq } from "drizzle-orm";
import { db, documentsTable, activityLogsTable } from "@workspace/db";
import {
  GetMatterDocumentsParams,
  GetMatterDocumentsResponse,
  CreateDocumentParams,
  CreateDocumentBody,
  CreateDocumentResponse,
  DeleteDocumentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/matters/:id/documents", async (req, res): Promise<void> => {
  const params = GetMatterDocumentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const docs = await db.select().from(documentsTable).where(eq(documentsTable.matterId, params.data.id)).orderBy(documentsTable.createdAt);
  res.json(GetMatterDocumentsResponse.parse(docs));
});

router.post("/matters/:id/documents", async (req, res): Promise<void> => {
  const params = CreateDocumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateDocumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [doc] = await db.insert(documentsTable).values({
    ...parsed.data,
    matterId: params.data.id,
    uploadedBy: currentUser(res).name,
  }).returning();
  await db.insert(activityLogsTable).values({
    matterId: params.data.id,
    action: "document_added",
    description: `Document added: ${doc.name}`,
    performedBy: currentUser(res).name,
  });
  res.status(201).json(CreateDocumentResponse.parse(doc));
});

router.delete("/documents/:id", async (req, res): Promise<void> => {
  const params = DeleteDocumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(documentsTable).where(eq(documentsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
