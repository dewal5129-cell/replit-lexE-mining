import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, clientsTable, mattersTable, teamMembersTable } from "@workspace/db";
import {
  ListClientsResponse,
  CreateClientBody,
  GetClientParams,
  GetClientResponse,
  UpdateClientParams,
  UpdateClientBody,
  UpdateClientResponse,
  DeleteClientParams,
  GetClientMattersParams,
  GetClientMattersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/clients", async (req, res): Promise<void> => {
  const clients = await db.select().from(clientsTable).orderBy(clientsTable.createdAt);
  res.json(ListClientsResponse.parse(clients));
});

router.post("/clients", async (req, res): Promise<void> => {
  const parsed = CreateClientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [client] = await db.insert(clientsTable).values(parsed.data).returning();
  res.status(201).json(GetClientResponse.parse(client));
});

router.get("/clients/:id", async (req, res): Promise<void> => {
  const params = GetClientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, params.data.id));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json(GetClientResponse.parse(client));
});

router.patch("/clients/:id", async (req, res): Promise<void> => {
  const params = UpdateClientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateClientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [client] = await db
    .update(clientsTable)
    .set(parsed.data)
    .where(eq(clientsTable.id, params.data.id))
    .returning();
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json(UpdateClientResponse.parse(client));
});

router.delete("/clients/:id", async (req, res): Promise<void> => {
  const params = DeleteClientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(clientsTable).where(eq(clientsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/clients/:id/matters", async (req, res): Promise<void> => {
  const params = GetClientMattersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const matters = await db.select().from(mattersTable).where(eq(mattersTable.clientId, params.data.id)).orderBy(mattersTable.createdAt);
  // Enrich with client name and lead attorney name
  const clients = await db.select().from(clientsTable).where(eq(clientsTable.id, params.data.id));
  const attorneys = matters
    .filter((m) => m.leadAttorneyId != null)
    .map((m) => m.leadAttorneyId!);
  const teamRows = attorneys.length
    ? await db.select().from(teamMembersTable)
    : [];
  const teamMap = new Map(teamRows.map((t) => [t.id, t.name]));
  const clientName = clients[0]?.name ?? null;
  const enriched = matters.map((m) => ({
    ...m,
    clientName,
    leadAttorneyName: m.leadAttorneyId ? (teamMap.get(m.leadAttorneyId) ?? null) : null,
  }));
  res.json(GetClientMattersResponse.parse(enriched));
});

export default router;
