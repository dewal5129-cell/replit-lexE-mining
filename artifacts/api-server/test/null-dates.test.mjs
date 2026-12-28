// Runs the built server against the database in DATABASE_URL. Use a throwaway
// database: the test adds a client and a matter and removes them afterwards.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const port = Number(process.env.TEST_PORT ?? 5099);
const base = `http://127.0.0.1:${port}/api`;
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const password = "correct horse battery";
const email = "admin@example.com";
const day = (value) => value && value.slice(0, 10);

let server;
let clientId;
let matterId;
let token;

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token && { "x-session-token": token }),
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: res.status, data };
}

async function ok(method, path, body) {
  const res = await call(method, path, body);
  assert.ok(res.status < 300, `${method} ${path}: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

before(async () => {
  const entry = fileURLToPath(new URL("../dist/index.mjs", import.meta.url));
  server = spawn(process.execPath, [entry], {
    env: { ...process.env, PORT: String(port), NODE_ENV: "production", LOG_LEVEL: "error", SETUP_CODE_SHA256: sha256("test-code") },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let attempt = 0; ; attempt++) {
    try {
      await fetch(base);
      break;
    } catch (err) {
      if (attempt >= 50 || server.exitCode !== null) throw err;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  // The database may already hold this login from an earlier run.
  const { needsSetup } = await ok("GET", "/auth/status");
  token = (
    needsSetup
      ? await ok("POST", "/auth/setup", { code: "test-code", name: "Test Admin", email, password })
      : await ok("POST", "/auth/login", { email, password })
  ).token;
  clientId = (await ok("POST", "/clients", {
    name: "Null date test",
    clientType: "corporate",
    email: "test@example.com",
  })).id;
  matterId = (await ok("POST", "/matters", {
    clientId,
    title: "Null date test",
    matterCategory: "mining",
    matterType: "licensing",
    openedAt: "2026-03-15",
    expectedCloseDate: "2026-12-27",
  })).id;
});

after(async () => {
  try {
    if (matterId) await call("DELETE", `/matters/${matterId}`);
    if (clientId) await call("DELETE", `/clients/${clientId}`);
  } finally {
    server?.kill();
  }
});

test("a matter's expected close date can be cleared", async () => {
  const matter = await ok("PATCH", `/matters/${matterId}`, { expectedCloseDate: null });
  assert.equal(matter.expectedCloseDate, null);
  assert.equal(day(matter.openedAt), "2026-03-15");
});

test("a null opening date is rejected and leaves the matter unchanged", async () => {
  const update = await call("PATCH", `/matters/${matterId}`, { openedAt: null });
  assert.equal(update.status, 400);
  const matter = await ok("GET", `/matters/${matterId}`);
  assert.equal(day(matter.openedAt), "2026-03-15");

  const create = await call("POST", "/matters", {
    clientId,
    title: "Should not be created",
    matterCategory: "mining",
    matterType: "licensing",
    openedAt: null,
  });
  if (create.status < 300) await call("DELETE", `/matters/${create.data.id}`);
  assert.equal(create.status, 400);
});

const cases = [
  {
    name: "task",
    path: "tasks",
    body: { title: "Task" },
    onCreate: ["dueDate"],
    onUpdate: ["dueDate", "completedAt"],
  },
  {
    name: "filing",
    path: "filings",
    body: { filingType: "renewal", agency: "MCO" },
    onCreate: ["filedAt", "expectedResponseDate"],
    onUpdate: ["filedAt", "expectedResponseDate", "receivedAt"],
  },
  {
    name: "milestone",
    path: "milestones",
    body: { title: "Milestone" },
    onCreate: ["dueDate"],
    onUpdate: ["dueDate", "completedAt"],
  },
];

for (const { name, path, body, onCreate, onUpdate } of cases) {
  test(`${name} dates stay empty when null, save when set, and can be cleared`, async () => {
    const fill = (keys, value) => Object.fromEntries(keys.map((key) => [key, value]));
    const created = await ok("POST", `/matters/${matterId}/${path}`, {
      ...body,
      ...fill(onCreate, null),
    });
    try {
      for (const key of onCreate) assert.equal(created[key], null, `create ${key}`);

      const set = await ok("PATCH", `/${path}/${created.id}`, fill(onUpdate, "2026-12-27"));
      for (const key of onUpdate) assert.equal(day(set[key]), "2026-12-27", `set ${key}`);

      const cleared = await ok("PATCH", `/${path}/${created.id}`, fill(onUpdate, null));
      for (const key of onUpdate) assert.equal(cleared[key], null, `clear ${key}`);
    } finally {
      await call("DELETE", `/${path}/${created.id}`);
    }
  });
}
