import assert from "node:assert/strict";
import pg from "pg";
import { once } from "node:events";
import { Server } from "node:http";
import { assess, reschedule, analyst } from "../.checks/plan.js";

// Isolate the real HTTP routes from credentials and external databases.
const rows = new Map();
pg.Pool = class {
  on() {}
  async query(sql, [id, snapshot]) {
    if (sql.startsWith("INSERT")) rows.set(id, snapshot);
    else if (sql.startsWith("DELETE")) rows.delete(id);
    else if (sql.startsWith("SELECT"))
      return { rows: rows.has(id) ? [{ snapshot: rows.get(id) }] : [] };
    else throw new Error("Unexpected query");
  }
};
const origin = "http://127.0.0.1:3691";
Object.assign(process.env, {
  APP_ORIGIN: origin,
  PORT: "3691",
  DEMO_PASSWORD: "",
  SKILLMIRROR_LOCAL: "0",
  NEXT_PUBLIC_BASE_PATH: "",
  DATABASE_URL: "postgresql://mock.neon.tech/test",
});
let server;
const listen = Server.prototype.listen;
Server.prototype.listen = function (...args) {
  server = this;
  return listen.apply(this, args);
};
await import("../backend/server.mjs");
Server.prototype.listen = listen;
if (!server.listening) await once(server, "listening");
let cookie = "";
async function call(method, body) {
  const res = await fetch(origin + "/api/progress", {
    method,
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify(body),
  });
  cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
  return res;
}
try {
  const start = "2026-12-18";
  const p = { role: analyst, start, days: [1, 5], hours: 0.5, months: 3 };
  const legacy = { p, log: { [start + "-0"]: start } };
  const checked = assess({ ...legacy, hintV1: true }, 0, true, start);
  const revised = reschedule(checked, { ...p, days: [2] }, start);
  for (const record of [legacy, revised]) {
    const data = {
      store: { active: analyst, plans: { [analyst]: record } },
      answers: [],
      scores: { [analyst]: [true] },
    };
    assert.equal((await call("PUT", data)).status, 200);
    assert.deepEqual(await (await call("GET")).json(), data);
    assert.equal((await call("DELETE")).status, 200);
    assert.equal((await call("GET")).status, 404);
  }
  console.log(
    "Legacy and adaptive backup round trips passed with simulated storage",
  );
} finally {
  server.close();
}
