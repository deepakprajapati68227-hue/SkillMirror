import { resourceRoutes } from "./resources.mjs";
import { studentKey, once } from "./work.mjs";
import { learning, learningRoutes } from "./learning.mjs";
import { audioRoutes } from "./audio.mjs";
import { studentRoutes, career, curriculum } from "./student.mjs";
import "./private.mjs";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { z } from "zod";
import { provider, coach, providers } from "./providers.mjs";
const env = process.env;
const port = Number(env.PORT || 3000);
const serverless = env.VERCEL === "1";
const deployedHost =
  env.VERCEL_ENV === "preview"
    ? env.VERCEL_URL
    : env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
const origin =
  env.APP_ORIGIN?.replace(/\/$/, "") ||
  (serverless && deployedHost
    ? "https://" + deployedHost
    : "http://localhost:" + port);
const local = ["http://localhost:" + port, "http://127.0.0.1:" + port].includes(
  origin,
);
const password = env.DEMO_PASSWORD;
if (
  !local &&
  (!origin.startsWith("https://") ||
    (!serverless && (!password || password.length < 20)) ||
    (password && password.length < 20))
)
  throw Error("Configure HTTPS APP_ORIGIN and a private DEMO_PASSWORD.");
const hash = (s) => createHash("sha256").update(s).digest();
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cache-Control": "private, no-store",
  });
  if (local && req.headers.host !== new URL(origin).host)
    return res.sendStatus(403);
  if (password) {
    const auth = Buffer.from(
      (req.get("authorization") || "").replace(/^Basic /i, ""),
      "base64",
    ).toString();
    if (!timingSafeEqual(hash(auth), hash("student:" + password)))
      return res
        .set("WWW-Authenticate", 'Basic realm="SkillMirror"')
        .sendStatus(401);
  }
  next();
});
const base = env.NEXT_PUBLIC_BASE_PATH || "";
const api = express.Router();
app.use(base + "/api", api);
if (!serverless)
  app.use(base || "/", express.static("out", { dotfiles: "deny" }));
audioRoutes(api, origin);
api.use(
  (req, res, next) => {
    if (
      req.method !== "GET" &&
      (req.get("origin") !== origin ||
        req.get("content-type")?.split(";")[0].trim().toLowerCase() !==
          "application/json")
    )
      return res.sendStatus(403);
    next();
  },
  express.json({ limit: "4mb" }),
);
let pool;
if (env.DATABASE_URL) {
  try {
    const db = new URL(env.DATABASE_URL);
    if (!db.hostname.endsWith(".neon.tech") || db.protocol !== "postgresql:")
      throw Error();
    pool = new pg.Pool({
      host: db.hostname,
      port: 5432,
      database: decodeURIComponent(db.pathname.slice(1)),
      user: decodeURIComponent(db.username),
      password: decodeURIComponent(db.password),
      ssl: { rejectUnauthorized: true },
      enableChannelBinding: true,
      connectionTimeoutMillis: 7000,
      statement_timeout: 8000,
      max: 4,
    });
    pool.on("error", () => console.warn("Database connection interrupted"));
    if (process.argv.includes("--accounts")) {
      await pool.query(
        await readFile(new URL("./accounts.sql", import.meta.url), "utf8"),
      );
      await pool.end();
      console.log("Account and library schema ready");
      process.exit(0);
    }
    if (process.argv.includes("--migrate")) {
      await pool.query(
        await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
      );
      await pool.end();
      process.exit(0);
    }
  } catch {
    console.error("Neon setup failed. Check the database settings.");
    process.exit(1);
  }
}
if (process.argv.includes("--migrate") || process.argv.includes("--accounts")) {
  console.error("DATABASE_URL required");
  process.exit(1);
}
api.use(
  ["/curriculum", "/learn", "/coach", "/lectures", "/resources"],
  async (req, res, next) => {
    const secret = req.headers.cookie?.match(
      /(?:^|; )sm_student=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (pool && secret) {
      const session = await pool
        .query(
          "SELECT student_id FROM public.sm_sessions WHERE token_hash=$1 AND expires_at>now()",
          [hash(secret).toString("hex")],
        )
        .catch(() => null);
      req.studentId = session?.rows[0]?.student_id;
    }
    next();
  },
);
api.get("/features", (req, res) =>
  res.json({
    database: !!pool,
    videos: !!env.YOUTUBE_API_KEY,
    resources: !!(env.TAVILY_API_KEY || env.YOUTUBE_API_KEY),
    discovery: provider("discovery"),
    interview: provider("interview"),
  }),
);
const role = career;
const picks = z.array(z.number().int().min(0).max(3)).max(3);
const scores = z.record(role, z.array(z.boolean()).max(1000));
const text = z.string().trim().min(1).max(2500);
api.post(
  "/lectures",
  rateLimit({ windowMs: 60000, limit: 15, keyGenerator: studentKey }),
  async (req, res) => {
    const data = z.object({ role, topic: text.max(180) }).safeParse(req.body);
    if (!data.success) return res.sendStatus(400);
    if (!env.YOUTUBE_API_KEY) return res.sendStatus(503);
    try {
      const query = new URLSearchParams({
        part: "snippet",
        type: "video",
        safeSearch: "strict",
        videoEmbeddable: "true",
        maxResults: "10",
        q: data.data.role + " " + data.data.topic + " tutorial",
      });
      const result = await fetch(
        "https://www.googleapis.com/youtube/v3/search?" + query,
        {
          headers: { "X-Goog-Api-Key": env.YOUTUBE_API_KEY },
          redirect: "error",
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!result.ok) throw Error();
      const { items } = await result.json();
      res.json({
        videos: items
          .filter((v) => /^[\w-]{11}$/.test(v.id.videoId))
          .map((v) => ({
            id: v.id.videoId,
            title: v.snippet.title,
            channel: v.snippet.channelTitle,
          })),
      });
    } catch {
      res.sendStatus(503);
    }
  },
);
const input = z.discriminatedUnion("task", [
  z.object({
    task: z.literal("mentor"),
    role,
    topic: text,
    question: text,
    page: text.optional(),
    progress: z.number().min(0).max(100).optional(),
    history: z
      .array(z.object({ question: text, answer: text }))
      .max(3)
      .optional(),
  }),
  z.object({ task: z.literal("followup"), role, question: text, answer: text }),
  z.object({
    task: z.literal("discovery"),
    preferences: z.array(z.string().max(200)).min(1).max(32),
    scores,
  }),
  z
    .object({
      task: z.literal("interview"),
      role,
      question: text.optional(),
      answer: text.optional(),
      followUp: text.optional(),
      reply: text.optional(),
      transcript: z
        .array(z.object({ question: text, answer: text }))
        .length(10)
        .optional(),
    })
    .refine(
      (v) =>
        !!v.transcript || !!(v.question && v.answer && v.followUp && v.reply),
    ),
]);
api.post(
  "/coach",
  rateLimit({ windowMs: 60000, limit: 12, keyGenerator: studentKey }),
  async (req, res) => {
    const data = input.safeParse(req.body);
    if (!data.success) return res.sendStatus(400);
    const task = data.data.task;
    for (const selected of providers(task)) {
      try {
        return res.json({
          message: await coach(task, data.data, undefined, undefined, selected),
        });
      } catch {}
    }
    res.sendStatus(503);
  },
);
const settings = z.object({
  role,
  start: z.iso.date(),
  months: z.union([z.literal(3), z.literal(6)]),
  hours: z.number().min(0.5).max(4).multipleOf(0.5),
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
});
learningRoutes(api);
resourceRoutes(api, pool);
const snapshot = z.object({
  learning: learning.optional(),
  answers: picks,
  discoveryV3: z.array(z.number().int().min(-1).max(9)).max(25).optional(),
  courses: z.record(career, curriculum).optional(),
  bookmarks: z.array(z.string().max(100)).max(500).optional(),
  scores,
  store: z
    .object({
      active: role,
      plans: z.record(
        role,
        z.object({
          p: settings,
          hintV1: z.boolean().optional(),
          attemptsV1: z
            .array(
              z.object({
                skill: z.literal("sql.distinct"),
                criterion: z.literal("Count each ID once"),
                date: z.iso.date(),
                question: z.number().int().nonnegative(),
                hint: z.boolean(),
                correct: z.boolean(),
                slot: z
                  .string()
                  .regex(/^\d{4}-\d\d-\d\d-[0-7]$/)
                  .optional(),
              }),
            )
            .max(1000)
            .optional(),
          revisionsV1: z
            .array(z.object({ through: z.iso.date(), settings }))
            .max(200)
            .optional(),
          log: z.record(z.string().regex(/^\d{4}-\d\d-\d\d-\d$/), z.iso.date()),
        }),
      ),
    })
    .refine((s) => !!s.plans[s.active]),
});
studentRoutes(api, pool, local, snapshot);
api.use(
  "/progress",
  rateLimit({ windowMs: 60000, limit: 30 }),
  async (req, res) => {
    if (!pool) return res.sendStatus(503);
    let token = req.headers.cookie?.match(
      /(?:^|; )sm_session=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (!token && req.method === "PUT") {
      token = randomBytes(32).toString("hex");
      res.cookie("sm_session", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: !local,
        maxAge: 90 * 86400000,
      });
    }
    if (!token) return res.sendStatus(404);
    const id = hash(token).toString("hex");
    if (req.method === "PUT") {
      const data = snapshot.safeParse(req.body);
      if (!data.success) return res.sendStatus(400);
      await pool.query(
        "INSERT INTO public.skillmirror_progress(session_hash,snapshot) VALUES($1,$2) ON CONFLICT(session_hash) DO UPDATE SET snapshot=excluded.snapshot, updated_at=now()",
        [id, data.data],
      );
      return res.json({ ok: true });
    }
    if (req.method === "DELETE") {
      await pool.query(
        "DELETE FROM public.skillmirror_progress WHERE session_hash=$1",
        [id],
      );
      return res.json({ ok: true });
    }
    if (req.method !== "GET") return res.sendStatus(405);
    const { rows } = await pool.query(
      "SELECT snapshot FROM public.skillmirror_progress WHERE session_hash=$1",
      [id],
    );
    if (!rows.length) return res.sendStatus(404);
    res.json(snapshot.parse(rows[0].snapshot));
  },
);
app.use((err, req, res, next) =>
  res.sendStatus([400, 413].includes(err.status) ? err.status : 503),
);
export default app;
if (!serverless)
  app.listen(Number(env.PORT || 3000), local ? "127.0.0.1" : "0.0.0.0");
