import { studentKey, once } from "./work.mjs";
import {
  randomUUID,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { generate } from "./path.mjs";
const digest = (x) => createHash("sha256").update(x).digest("hex");
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
const field = z.string().trim().min(1).max(120);
const login = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(10).max(128),
});
const profile = z.object({
  name: field,
  college: field,
  degree: field,
  branch: field,
  semester: field,
  year: field,
  level: field,
  goal: field,
});
const token = (req) =>
  digest(
    req.headers.cookie?.match(
      /(?:^|; )sm_student=([a-f0-9]{64})(?:;|$)/,
    )?.[1] || "",
  );
export const career = z
  .string()
  .trim()
  .min(2)
  .max(70)
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} .+#&'()\/-]+$/u)
  .refine((v) => !(v in Object.prototype));
const item = z.string().trim().min(1).max(220);
export const curriculum = z
  .object({
    modules: z.array(z.array(item).length(5)).length(12),
    resources: z
      .array(z.number().int().min(-1).max(28))
      .length(12)
      .optional()
      .catch(undefined),
    checks: z.array(z.tuple([item, item, item])).length(2),
    interviews: z.array(z.tuple([item, item, item, item])).length(2),
  })
  .refine((x) => new Set(x.modules.map((m) => m[0].toLowerCase())).size === 12);
export function studentRoutes(api, pool, local, snapshot) {
  const cookie = {
    httpOnly: true,
    sameSite: "strict",
    secure: !local,
    path: "/",
  };
  const limits = rateLimit({ windowMs: 60000, limit: 10 });
  api.post(["/register", "/login"], limits, async (req, res) => {
    if (!pool) return res.sendStatus(503);
    const signup = req.path === "/register";
    const parsed = (signup ? login.extend({ profile }) : login).safeParse(
      req.body,
    );
    if (!parsed.success) return res.sendStatus(400);
    const { email, password, profile: details } = parsed.data;
    let user;
    if (signup) {
      const salt = randomBytes(16).toString("hex");
      const hash = salt + ":" + (await derive(password, salt)).toString("hex");
      user = (
        await pool.query(
          "INSERT INTO public.sm_students(id,email,profile,password_hash) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING RETURNING id,email,profile,state,revision",
          [randomUUID(), email, details, hash],
        )
      ).rows[0];
      if (!user) return res.sendStatus(409);
    } else {
      user = (
        await pool.query(
          "SELECT id,email,profile,state,revision,password_hash FROM public.sm_students WHERE email=$1",
          [email],
        )
      ).rows[0];
      const [salt, stored] = (user?.password_hash || "missing:").split(":");
      const computed = await derive(password, salt);
      if (!user || !timingSafeEqual(computed, Buffer.from(stored, "hex")))
        return res.sendStatus(401);
      delete user.password_hash;
    }
    const secret = randomBytes(32).toString("hex");
    await pool.query(
      "DELETE FROM public.sm_sessions WHERE expires_at<=now() OR token_hash=$1",
      [token(req)],
    );
    await pool.query(
      "INSERT INTO public.sm_sessions VALUES($1,$2,now()+interval '7 days')",
      [digest(secret), user.id],
    );
    res
      .cookie("sm_student", secret, { ...cookie, maxAge: 604800000 })
      .json(user);
  });
  api.post("/logout", async (req, res) => {
    if (pool)
      await pool.query("DELETE FROM public.sm_sessions WHERE token_hash=$1", [
        token(req),
      ]);
    res.clearCookie("sm_student", cookie).sendStatus(204);
  });
  api.get("/student", async (req, res) => {
    if (!pool || !req.headers.cookie?.includes("sm_student="))
      return res.json(null);
    const result = await pool.query(
      "SELECT id,email,profile,state,revision FROM public.sm_students JOIN public.sm_sessions ON id=student_id WHERE token_hash=$1 AND expires_at>now()",
      [token(req)],
    );
    res.json(result.rows[0] || null);
  });
  api.put("/student", async (req, res) => {
    if (!pool) return res.sendStatus(503);
    const data = z
      .object({
        id: z.uuid(),
        revision: z.number().int().nonnegative(),
        state: snapshot,
      })
      .safeParse(req.body);
    if (!data.success) return res.sendStatus(400);
    const { id, state, revision } = data.data;
    const result = await pool.query(
      "UPDATE public.sm_students SET state=$1,revision=revision+1 FROM public.sm_sessions WHERE id=$2 AND student_id=id AND token_hash=$3 AND expires_at>now() AND revision=$4 RETURNING revision",
      [state, id, token(req), revision],
    );
    if (!result.rowCount) return res.sendStatus(409);
    res.json(result.rows[0]);
  });
  api.post(
    "/curriculum",
    rateLimit({ windowMs: 60000, limit: 5, keyGenerator: studentKey }),
    async (req, res) => {
      const parsed = z
        .object({
          role: career,
          region: z.string().trim().min(2).max(45).default("India"),
          refresh: z.boolean().optional(),
          previous: curriculum.optional(),
          index: z.number().int().min(0).max(11).optional(),
          level: z.enum(["Beginner", "Intermediate", "Advanced"]),
        })
        .safeParse(req.body);
      if (!parsed.success) return res.sendStatus(400);
      const { role, level, region, refresh, previous, index } = parsed.data;
      if ((index != null) !== !!previous) return res.sendStatus(400);
      const key = digest(
        JSON.stringify([
          "verified-v3",
          role.toLowerCase().replace(/\s+/g, " "),
          level,
          region,
        ]),
      );
      try {
        const result = await once(
          key +
            ":" +
            !!refresh +
            (previous ? digest(JSON.stringify([previous, index])) : ""),
          async () => {
            if (pool && !refresh && !previous) {
              const cached = await pool
                .query(
                  "SELECT curriculum FROM public.sm_careers WHERE cache_key=$1 AND created_at>now()-interval '30 days'",
                  [key],
                )
                .catch(() => null);
              const check = curriculum.safeParse(cached?.rows[0]?.curriculum);
              if (check.success) return { course: check.data, cached: true };
            }
            const course = await generate(parsed.data, curriculum);
            if (pool && !previous)
              await pool
                .query(
                  "INSERT INTO public.sm_careers(cache_key,curriculum) VALUES($1,$2) ON CONFLICT(cache_key) DO UPDATE SET curriculum=excluded.curriculum,created_at=now()",
                  [key, course],
                )
                .catch(() => {});
            return { course, cached: false };
          },
        );
        return res.json(result);
      } catch {}
      res.sendStatus(503);
    },
  );
}
