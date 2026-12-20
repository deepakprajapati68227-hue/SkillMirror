import pg from "pg";
import { Server } from "node:http";
import { once } from "node:events";
import { isDeepStrictEqual } from "node:util";
import { randomInt } from "node:crypto";

// Opt-in live smoke test. Only synthetic data and a fresh guest cookie.
const port = randomInt(40000, 49000);
const origin = "http://127.0.0.1:" + port;
Object.assign(process.env, {
  PORT: String(port),
  APP_ORIGIN: origin,
  DEMO_PASSWORD: "",
  NEXT_PUBLIC_BASE_PATH: "",
});
const code = (e) =>
  /^[A-Z0-9_]{3,40}$/.test(e?.cause?.code || e?.code)
    ? e.cause?.code || e.code
    : "unavailable";
const request = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const provider = new URL(url).hostname === "api.groq.com" ? "Groq" : "Gemini";
  try {
    const res = await request(url, opts);
    console.log(provider, "upstream HTTP", res.status);
    if (!res.ok) {
      const err = (
        await res
          .clone()
          .json()
          .catch(() => ({}))
      ).error;
      if (provider === "Gemini")
        console.log(
          "Gemini error type",
          [
            "not found",
            "no longer available",
            "deprecated",
            "not supported",
            "permission",
            "quota",
            "billing",
            "access",
            "retired",
            "invalid",
          ].filter((x) => err?.message?.toLowerCase().includes(x)),
          "format",
          res.headers.get("content-type")?.split(";")[0],
        );
      const flag =
        err?.details?.find((d) => d.reason)?.reason || err?.code || err?.status;
      if (typeof flag === "string" && /^[A-Za-z_]{3,40}$/.test(flag))
        console.log(provider, flag);
    }
    return res;
  } catch (e) {
    console.log(provider, code(e));
    throw e;
  }
};
let pool;
const query = pg.Pool.prototype.query;
pg.Pool.prototype.query = async function (...args) {
  pool = this;
  try {
    return await query.apply(this, args);
  } catch (e) {
    console.log("Neon", code(e));
    throw e;
  }
};
let server;
const listen = Server.prototype.listen;
Server.prototype.listen = function (...args) {
  server = this;
  return listen.apply(this, args);
};
await import("../backend/local.mjs");
Server.prototype.listen = listen;
if (!server.listening) await once(server, "listening");
async function api(route, method = "GET", data, cookie = "") {
  return request(origin + "/api/" + route, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      Cookie: cookie,
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(60000),
  });
}
const role = "Data Analysis",
  start = "2026-12-18";
const scores = { [role]: [false, true] };
async function coach(body) {
  const res = await api("coach", "POST", body);
  const message = (await res.json().catch(() => ({}))).message;
  console.log(
    body.task,
    "/api/coach",
    res.status,
    "nonempty reply",
    Boolean(message?.trim()),
  );
  if (!res.ok || !message?.trim()) throw Error();
}
async function backup() {
  const record = {
    p: { role, start, months: 3, hours: 1, days: [1, 5] },
    log: { [start + "-0"]: start },
    attemptsV1: [
      {
        skill: "sql.distinct",
        criterion: "Count each ID once",
        date: start,
        question: 1,
        hint: false,
        correct: true,
        slot: start + "-1",
      },
    ],
  };
  const data = {
    store: { active: role, plans: { [role]: record } },
    answers: [1, 1, 1],
    scores,
  };
  const saved = await api("progress", "PUT", data);
  console.log("Neon save", saved.status);
  const cookie = saved.headers.get("set-cookie")?.split(";")[0];
  if (!saved.ok || !cookie) throw Error();
  try {
    const restored = await api("progress", "GET", undefined, cookie);
    const match = restored.ok && isDeepStrictEqual(await restored.json(), data);
    console.log("Neon restore", restored.status, "exact match", match);
    const other = await api("progress", "GET");
    console.log("Separate guest", other.status);
    if (!match || other.status !== 404) throw Error();
  } finally {
    const removed = await api("progress", "DELETE", undefined, cookie);
    const after = await api("progress", "GET", undefined, cookie);
    console.log("Neon cleanup", removed.status, "after deletion", after.status);
    if (!removed.ok || after.status !== 404) throw Error();
  }
}
try {
  const config = await (await api("features")).json();
  console.log("Configured routes", config);
  const jobs = [];
  const only = process.argv.includes("--gemini");
  if (!only && config.database) jobs.push(backup());
  if (!only && config.interview === "Groq")
    jobs.push(
      coach({
        task: "interview",
        role,
        question: "How would you count applicants?",
        answer: "I would count rows.",
        followUp: "What about repeat submissions?",
        reply: "I would count distinct student IDs.",
      }),
    );
  if (config.discovery === "Gemini")
    jobs.push(
      coach({
        task: "discovery",
        preferences: [
          "Find trends in tables",
          "Explain reports",
          "Compare groups",
        ],
        scores,
      }),
    );
  const results = await Promise.allSettled(jobs);
  if (
    results.length !== (only ? 1 : 3) ||
    results.some((r) => r.status === "rejected")
  )
    process.exitCode = 1;
} finally {
  server.close();
  await pool?.end();
}
