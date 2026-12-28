import type { NextFunction, Request, Response } from "express";
import { and, eq, gt } from "drizzle-orm";
import { appSessionsTable, appUsersTable, db, type AppUser } from "@workspace/db";
import { sha256 } from "../lib/passwords";

export const currentUser = (res: Response): AppUser => res.locals.user as AppUser;

export function sessionToken(req: Request): string | null {
  // pplx.app removes Authorization headers before they reach this server.
  const token = req.get("x-session-token") ?? "";
  return /^[0-9a-f]{64}$/.test(token) ? token : null;
}

export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = sessionToken(req);
  const [row] = token
    ? await db
        .select({ user: appUsersTable })
        .from(appSessionsTable)
        .innerJoin(appUsersTable, eq(appUsersTable.id, appSessionsTable.userId))
        .where(
          and(
            eq(appSessionsTable.tokenHash, sha256(token)),
            gt(appSessionsTable.expiresAt, new Date()),
            eq(appUsersTable.isActive, true),
          ),
        )
    : [];
  if (!row) {
    res.status(401).json({ error: "Sign in to continue" });
    return;
  }
  res.locals.user = row.user;
  next();
}

export function requireOwnPassword(_req: Request, res: Response, next: NextFunction): void {
  if (currentUser(res).mustChangePassword) {
    res.status(403).json({ error: "Choose your own password first" });
    return;
  }
  next();
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction): void {
  if (currentUser(res).role !== "admin") {
    res.status(403).json({ error: "Only an administrator can manage logins" });
    return;
  }
  next();
}
