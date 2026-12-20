import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
import { Server } from "node:http";
import { once } from "node:events";
let pool,
  server,
  cookie = "";
const query = pg.Pool.prototype.query,
  listen = Server.prototype.listen;
pg.Pool.prototype.query = function (...args) {
  pool = this;
  return query.apply(this, args);
};
Server.prototype.listen = function (...args) {
  server = this;
  return listen.apply(this, args);
};
const origin = "http://127.0.0.1:3912";
Object.assign(process.env, {
  PORT: "3912",
  APP_ORIGIN: origin,
  DEMO_PASSWORD: "",
  NEXT_PUBLIC_BASE_PATH: "",
});
await import("../backend/local.mjs");
if (!server.listening) await once(server, "listening");
const email = randomUUID() + "@example.invalid",
  login = { email, password: randomUUID() };
async function call(route, data, method = data ? "POST" : "GET", status = 200) {
  const r = await fetch(origin + "/api/" + route, {
    method,
    headers: {
      Origin: origin,
      Cookie: cookie,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  console.log(route, method, r.status);
  assert.equal(r.status, status);
  cookie = r.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  return r.status === 200 ? r.json() : null;
}
try {
  const user = await call("register", {
    ...login,
    profile: {
      name: "Demo",
      degree: "B.Tech",
      branch: "ECE",
      semester: "4",
      year: "2028",
      college: "Example",
      goal: "Internship",
      level: "Beginner",
    },
  });
  const follow = await call("coach", {
    task: "followup",
    role: "Robotics Engineer",
    question: "How would you test a sensor?",
    answer: "I would compare readings to a known distance.",
  });
  assert.ok(follow.message?.trim());
  console.log("Interview follow-up received");
  const request = { role: "Robotics Engineer", level: "Beginner" };
  const { course } = await call("curriculum", request);
  assert.equal(course.modules.length, 12);
  console.log(
    "12 modules, cache hit",
    (await call("curriculum", request)).cached,
  );
  const role = request.role;
  const state = {
    answers: [],
    scores: {},
    discoveryV3: [1, -1],
    courses: { [role]: course },
    store: {
      active: role,
      plans: {
        [role]: {
          log: {},
          p: { role, start: "2026-12-18", months: 3, hours: 1, days: [1] },
        },
      },
    },
  };
  const update = { id: user.id, revision: 0, state };
  await call("student", update, "PUT");
  await call("student", update, "PUT", 409);
  await call("logout", {}, "POST", 204);
  assert.equal(await call("student"), null);
  await call("login", { email, password: randomUUID() }, "POST", 401);
  const restored = await call("login", login);
  assert.deepEqual(restored.state, state);
  console.log("Account state restored");
} finally {
  if (pool) {
    const removed = await pool.query(
      "DELETE FROM public.sm_students WHERE email=$1",
      [email],
    );
    console.log("Disposable profiles removed", removed.rowCount);
    await pool.end();
  }
  server.close();
}
