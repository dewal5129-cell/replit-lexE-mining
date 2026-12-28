import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { createNeonHttpDb } from "./neon-http";
import * as schema from "./schema";

const { Pool } = pg;

function connect(): NodePgDatabase<typeof schema> {
  const { NEON_HTTP_URL, NEON_HTTP_TOKEN, NEON_PROJECT_ID, DATABASE_URL } =
    process.env;
  if (NEON_HTTP_URL) {
    if (!NEON_HTTP_TOKEN || !NEON_PROJECT_ID) {
      throw new Error("NEON_HTTP_TOKEN and NEON_PROJECT_ID must be set with NEON_HTTP_URL");
    }
    return createNeonHttpDb({
      baseUrl: NEON_HTTP_URL,
      token: NEON_HTTP_TOKEN,
      projectId: NEON_PROJECT_ID,
    });
  }
  if (!DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be set. Did you forget to provision a database?",
    );
  }
  return drizzle(new Pool({ connectionString: DATABASE_URL }), { schema });
}

export const db = connect();

export * from "./schema";
