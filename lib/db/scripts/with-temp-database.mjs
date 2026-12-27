// Creates an empty database on the server in DATABASE_URL, runs a command with
// DATABASE_URL pointing at it, then drops it. Existing databases are untouched.
// Usage: node scripts/with-temp-database.mjs <command> [args...]
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import pg from "pg";

const adminUrl = process.env.DATABASE_URL;
const [command, ...args] = process.argv.slice(2);
if (!adminUrl) {
  console.error("DATABASE_URL is not set. In GitHub Actions it comes from the NEON_TEST_DATABASE_URL secret.");
  process.exit(1);
}
if (!command) {
  console.error("Usage: node scripts/with-temp-database.mjs <command> [args...]");
  process.exit(1);
}

const name = `pr_check_${randomBytes(6).toString("hex")}`;
const tempUrl = new URL(adminUrl);
tempUrl.pathname = `/${name}`;

async function admin(sql) {
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

await admin(`CREATE DATABASE ${name}`);
try {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: tempUrl.href },
  });
  if (result.error) console.error(result.error.message);
  process.exitCode = result.status ?? 1;
} finally {
  await admin(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
}
