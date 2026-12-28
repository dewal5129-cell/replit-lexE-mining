// Runs the built server against the throwaway database in DATABASE_URL.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const port = Number(process.env.TEST_PORT ?? 5099);
const base = `http://127.0.0.1:${port}/api`;
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const password = "correct horse battery";
const email = "admin@example.com";

let server;
let admin;

async function call(method, path, body, token) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token && { "x-session-token": token }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) };
}

const login = (user, secret) => call("POST", "/auth/login", { email: user, password: secret });

async function newStaff() {
  const created = await call("POST", "/logins", { name: "Test Staff", email: `${randomUUID()}@example.com`, role: "staff" }, admin);
  assert.equal(created.status, 201);
  return { ...created.data.user, oneTimePassword: created.data.oneTimePassword };
}

before(async () => {
  const entry = fileURLToPath(new URL("../dist/index.mjs", import.meta.url));
  server = spawn(process.execPath, [entry], {
    env: { ...process.env, PORT: String(port), NODE_ENV: "production", LOG_LEVEL: "fatal", SETUP_CODE_SHA256: sha256("test-code") },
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
  const { data } = await call("GET", "/auth/status");
  if (data.needsSetup) {
    const setup = { name: "Test Admin", email, password };
    assert.equal((await call("POST", "/auth/setup", { ...setup, code: "wrong" })).status, 403);
    const both = await Promise.all([1, 2].map(() => call("POST", "/auth/setup", { ...setup, code: "test-code" })));
    assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
  }
  const signedIn = await login(email, password);
  assert.equal(signedIn.status, 200);
  admin = signedIn.data.token;
});

after(() => server?.kill());

test("every data route refuses a request without a valid login", async () => {
  const routes = [
    ["GET", "/clients"], ["POST", "/clients"], ["GET", "/clients/1"], ["PATCH", "/clients/1"], ["DELETE", "/clients/1"],
    ["GET", "/clients/1/matters"], ["GET", "/team"], ["POST", "/team"], ["PATCH", "/team/1"], ["DELETE", "/team/1"],
    ["GET", "/matters"], ["POST", "/matters"], ["GET", "/matters/1"], ["PATCH", "/matters/1"], ["DELETE", "/matters/1"],
    ["POST", "/matters/1/advance-stage"], ["GET", "/matters/1/timeline"], ["GET", "/matters/1/tasks"], ["POST", "/matters/1/tasks"],
    ["PATCH", "/tasks/1"], ["DELETE", "/tasks/1"], ["GET", "/matters/1/filings"], ["PATCH", "/filings/1"], ["DELETE", "/filings/1"],
    ["GET", "/matters/1/documents"], ["DELETE", "/documents/1"], ["GET", "/matters/1/milestones"], ["DELETE", "/milestones/1"],
    ["GET", "/dashboard/summary"], ["GET", "/dashboard/pipeline"], ["GET", "/dashboard/recent-activity"],
    ["GET", "/dashboard/upcoming-deadlines"], ["GET", "/logins"], ["POST", "/logins"], ["PATCH", "/logins/1"],
  ];
  for (const token of [undefined, "0".repeat(64)]) {
    for (const [method, path] of routes) {
      const res = await call(method, path, method === "GET" ? undefined : {}, token);
      assert.equal(res.status, 401, `${method} ${path}`);
    }
  }
});

test("setup cannot be repeated and other sites get no access header", async () => {
  const again = await call("POST", "/auth/setup", { code: "test-code", name: "Someone", email: "x@example.com", password });
  assert.equal(again.status, 409);
  assert.equal(again.headers.get("access-control-allow-origin"), null);
});

test("staff must replace the one-time password and cannot manage logins", async () => {
  const staff = await newStaff();
  const { data } = await login(staff.email, staff.oneTimePassword);
  assert.equal((await call("GET", "/clients", undefined, data.token)).status, 403);
  assert.equal((await call("POST", "/auth/password", { currentPassword: staff.oneTimePassword, newPassword: "short" }, data.token)).status, 400);
  assert.equal((await call("POST", "/auth/password", { currentPassword: staff.oneTimePassword, newPassword: password }, data.token)).status, 200);
  assert.equal((await call("GET", "/clients", undefined, data.token)).status, 200);
  assert.equal((await call("GET", "/logins", undefined, data.token)).status, 403);
  assert.equal((await login(staff.email, staff.oneTimePassword)).status, 401);

  // Turning the login off ends the open session at once.
  assert.equal((await call("PATCH", `/logins/${staff.id}`, { isActive: false }, admin)).status, 200);
  assert.equal((await call("GET", "/clients", undefined, data.token)).status, 401);
  assert.equal((await login(staff.email, password)).status, 401);
});

test("guesses sent together cannot get past the limit", async () => {
  const staff = await newStaff();
  const guesses = await Promise.all(Array.from({ length: 60 }, () => login(staff.email, "wrong")));
  const checked = guesses.filter((r) => r.status === 401).length;
  assert.equal(checked, 6);
  assert.equal(guesses.length - checked, guesses.filter((r) => r.status === 429).length);
});

test("six wrong passwords lock a login, even when sent together", async () => {
  const staff = await newStaff();
  await Promise.all(Array.from({ length: 6 }, () => login(staff.email, "wrong")));
  assert.equal((await login(staff.email, staff.oneTimePassword)).status, 429);
  const reset = await call("PATCH", `/logins/${staff.id}`, { resetPassword: true }, admin);
  assert.equal((await login(staff.email, reset.data.oneTimePassword)).status, 200);
});

test("signing out ends the session, and activity carries the person's name", async () => {
  const client = await call("POST", "/clients", { name: "Auth test", clientType: "corporate", email: "a@example.com" }, admin);
  const matter = await call("POST", "/matters", { clientId: client.data.id, title: "Auth test", matterCategory: "mining", matterType: "licensing" }, admin);
  try {
    const forged = await call("POST", `/matters/${matter.data.id}/activity`, { action: "note", description: "Test", performedBy: "Someone else" }, admin);
    assert.equal(forged.data.performedBy, "Test Admin");
    const doc = await call("POST", `/matters/${matter.data.id}/documents`, { name: "Test", docType: "other", uploadedBy: "Someone else" }, admin);
    assert.equal(doc.data.uploadedBy, "Test Admin");
    await call("DELETE", `/documents/${doc.data.id}`, undefined, admin);
    const { data } = await call("GET", `/matters/${matter.data.id}/timeline`, undefined, admin);
    assert.equal(data[0].performedBy, "Test Admin");
  } finally {
    await call("DELETE", `/matters/${matter.data.id}`, undefined, admin);
    await call("DELETE", `/clients/${client.data.id}`, undefined, admin);
  }
  const { data } = await login(email, password);
  assert.equal((await call("POST", "/auth/logout", undefined, data.token)).status, 204);
  assert.equal((await call("GET", "/auth/me", undefined, data.token)).status, 401);
});
