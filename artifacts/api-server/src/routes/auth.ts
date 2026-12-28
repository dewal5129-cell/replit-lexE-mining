import { Router, type IRouter } from "express";
import { and, asc, eq, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import { z } from "zod/v4";
import { appSessionsTable, appUsersTable, db, type AppUser } from "@workspace/db";
import { hashPassword, newOneTimePassword, newToken, sha256, verifyPassword } from "../lib/passwords";
import { sessionToken, currentUser, requireAdmin, requireOwnPassword, requireUser } from "../middlewares/auth";

const SESSION_HOURS = 12;
const MAX_FAILURES = 6;
const LOCK_MINUTES = 15;

const router: IRouter = Router();

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")).pipe(z.string().max(200));
const name = z.string().trim().min(2, "Enter a name").max(120);
const password = z.string().min(12, "Use at least 12 characters").max(200);

const firstError = (error: z.ZodError) => error.issues[0]?.message ?? "Invalid request";

const publicUser = (u: AppUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  isActive: u.isActive,
  mustChangePassword: u.mustChangePassword,
});

async function startSession(user: AppUser) {
  const token = newToken();
  await db.delete(appSessionsTable).where(lt(appSessionsTable.expiresAt, new Date()));
  await db.insert(appSessionsTable).values({
    tokenHash: sha256(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + SESSION_HOURS * 3_600_000),
  });
  return { token, user: publicUser(user) };
}

const hasUsers = async () =>
  (await db.select({ id: appUsersTable.id }).from(appUsersTable).limit(1)).length > 0;

// Checked when the email is unknown, so both cases take the same time.
const decoyHash = hashPassword(newToken());

// ── Before sign-in ───────────────────────────────────────────────────

router.get("/auth/status", async (_req, res): Promise<void> => {
  res.json({ needsSetup: !(await hasUsers()) });
});

router.post("/auth/setup", async (req, res): Promise<void> => {
  const parsed = z.object({ code: z.string().trim(), email, name, password }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }
  const expected = process.env.SETUP_CODE_SHA256;
  if (!expected || sha256(parsed.data.code) !== expected) {
    res.status(403).json({ error: "That setup code is not right" });
    return;
  }
  // The first login always takes id 1, so two setups at once cannot both win.
  const [user] = (await hasUsers())
    ? []
    : await db
        .insert(appUsersTable)
        .values({
          id: 1,
          email: parsed.data.email,
          name: parsed.data.name,
          role: "admin",
          passwordHash: await hashPassword(parsed.data.password),
          mustChangePassword: false,
        })
        .onConflictDoNothing()
        .returning();
  if (!user) {
    res.status(409).json({ error: "Setup is already done. Sign in instead." });
    return;
  }
  await db.execute(sql`select setval(pg_get_serial_sequence('app_users', 'id'), 1)`);
  res.status(201).json(await startSession(user));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = z.object({ email, password: z.string().min(1).max(200) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter your email and password" });
    return;
  }
  // Every attempt is counted before the slow password check, in one statement,
  // so guesses sent together cannot slip past the limit.
  const byEmail = eq(appUsersTable.email, parsed.data.email);
  const [user] = await db
    .update(appUsersTable)
    .set({
      failedLogins: sql`case when ${appUsersTable.failedLogins} + 1 >= ${MAX_FAILURES}::int then 0 else ${appUsersTable.failedLogins} + 1 end`,
      lockedUntil: sql`case when ${appUsersTable.failedLogins} + 1 >= ${MAX_FAILURES}::int then now() + ${`${LOCK_MINUTES} minutes`}::interval else null end`,
    })
    .where(and(byEmail, or(isNull(appUsersTable.lockedUntil), lte(appUsersTable.lockedUntil, sql`now()`))))
    .returning();
  if (!user && (await db.select({ id: appUsersTable.id }).from(appUsersTable).where(byEmail)).length > 0) {
    res.status(429).json({ error: `Too many wrong passwords. Try again in ${LOCK_MINUTES} minutes.` });
    return;
  }
  const matches = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await decoyHash));
  if (!user || !matches || !user.isActive) {
    res.status(401).json({ error: "Email or password is not right" });
    return;
  }
  await db.update(appUsersTable).set({ failedLogins: 0, lockedUntil: null }).where(eq(appUsersTable.id, user.id));
  res.json(await startSession(user));
});

// ── Everything below needs a signed-in user ──────────────────────────

router.use(requireUser);

router.get("/auth/me", (_req, res) => {
  res.json(publicUser(currentUser(res)));
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  await db.delete(appSessionsTable).where(eq(appSessionsTable.tokenHash, sha256(sessionToken(req)!)));
  res.sendStatus(204);
});

router.post("/auth/password", async (req, res): Promise<void> => {
  const parsed = z.object({ currentPassword: z.string().max(200), newPassword: password }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }
  const user = currentUser(res);
  if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    res.status(400).json({ error: "Your current password is not right" });
    return;
  }
  if (parsed.data.newPassword === parsed.data.currentPassword) {
    res.status(400).json({ error: "Choose a different password" });
    return;
  }
  const [updated] = await db
    .update(appUsersTable)
    .set({ passwordHash: await hashPassword(parsed.data.newPassword), mustChangePassword: false })
    .where(eq(appUsersTable.id, user.id))
    .returning();
  // Sign out this person's other devices.
  await db
    .delete(appSessionsTable)
    .where(and(eq(appSessionsTable.userId, user.id), ne(appSessionsTable.tokenHash, sha256(sessionToken(req)!))));
  res.json(publicUser(updated));
});

router.use(requireOwnPassword);

// ── Managing logins ──────────────────────────────────────────────────

router.use("/logins", requireAdmin);

router.get("/logins", async (_req, res): Promise<void> => {
  const users = await db.select().from(appUsersTable).orderBy(asc(appUsersTable.name));
  res.json(users.map(publicUser));
});

router.post("/logins", async (req, res): Promise<void> => {
  const parsed = z.object({ email, name, role: z.enum(["admin", "staff"]) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }
  const oneTimePassword = newOneTimePassword();
  const [user] = await db
    .insert(appUsersTable)
    .values({ ...parsed.data, passwordHash: await hashPassword(oneTimePassword) })
    .onConflictDoNothing()
    .returning();
  if (!user) {
    res.status(409).json({ error: "That email already has a login" });
    return;
  }
  res.status(201).json({ user: publicUser(user), oneTimePassword });
});

router.patch("/logins/:id", async (req, res): Promise<void> => {
  const params = z.object({ id: z.coerce.number().int().positive() }).safeParse(req.params);
  const parsed = z
    .object({ isActive: z.boolean().optional(), resetPassword: z.literal(true).optional() })
    .refine((b) => (b.isActive === undefined) !== (b.resetPassword === undefined))
    .safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  // An administrator can't lock themselves out, so one always remains.
  if (params.data.id === currentUser(res).id) {
    res.status(400).json({ error: "Ask another administrator to change your login" });
    return;
  }
  const oneTimePassword = parsed.data.resetPassword ? newOneTimePassword() : undefined;
  const [user] = await db
    .update(appUsersTable)
    .set(
      oneTimePassword
        ? {
            passwordHash: await hashPassword(oneTimePassword),
            mustChangePassword: true,
            failedLogins: 0,
            lockedUntil: null,
          }
        : { isActive: parsed.data.isActive },
    )
    .where(eq(appUsersTable.id, params.data.id))
    .returning();
  if (!user) {
    res.status(404).json({ error: "Login not found" });
    return;
  }
  await db.delete(appSessionsTable).where(eq(appSessionsTable.userId, user.id));
  res.json({ user: publicUser(user), oneTimePassword });
});

export default router;
