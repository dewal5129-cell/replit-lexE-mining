import { drizzle } from "drizzle-orm/pg-proxy";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

// Dates and timestamps stay as text: drizzle does its own conversion.
const KEEP_AS_TEXT = new Set([1082, 1114, 1184, 1186]);

type NeonResult = {
  rows: (string | null)[][];
  fields: { dataTypeID: number }[];
};

/**
 * Talks to Neon over HTTPS instead of a Postgres socket. Used on hosts that
 * keep the connection string in a credential vault and add it to outgoing
 * requests, so this process never sees the database password.
 */
export function createNeonHttpDb(options: {
  baseUrl: string;
  token: string;
  projectId: string;
}): NodePgDatabase<typeof schema> {
  const endpoint = `${options.baseUrl.replace(/\/+$/, "")}/sql`;

  async function send(query: string, params: unknown[]): Promise<NeonResult> {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": options.token,
        "neon-raw-text-output": "true",
        "neon-array-mode": "true",
      },
      body: JSON.stringify({ query, params }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        code?: string;
      } | null;
      // The body can echo query values, so only the status and code are kept.
      throw Object.assign(new Error(`Database request failed (${response.status})`), {
        code: body?.code,
      });
    }
    return (await response.json()) as NeonResult;
  }

  // Several Neon projects can share one API host. Refuse to touch any but ours.
  let checked: Promise<void> | null = null;
  function checkProject(): Promise<void> {
    checked ??= send("select current_setting('neon.project_id', true)", []).then(
      (result) => {
        if (result.rows[0]?.[0] !== options.projectId) {
          throw new Error("Connected to the wrong Neon project; refusing to continue");
        }
      },
    ).catch((err) => {
      checked = null;
      throw err;
    });
    return checked;
  }

  const db = drizzle(
    async (query, params) => {
      await checkProject();
      const result = await send(query, params);
      const parsers = result.fields.map(({ dataTypeID }) =>
        KEEP_AS_TEXT.has(dataTypeID) ? null : pg.types.getTypeParser(dataTypeID, "text"),
      );
      return {
        rows: result.rows.map((row) =>
          row.map((value, i) =>
            value === null || !parsers[i] ? value : parsers[i](value),
          ),
        ),
      };
    },
    { schema },
  );
  // Same query builder; the app uses no transactions or raw driver results.
  return db as unknown as NodePgDatabase<typeof schema>;
}
