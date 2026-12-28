import { ipKeyGenerator } from "express-rate-limit";
const inflight = new Map(),
  queues = new Map();
export const studentKey = (req) => req.studentId || ipKeyGenerator(req.ip);
export function once(key, fn) {
  if (!inflight.has(key))
    inflight.set(
      key,
      Promise.resolve()
        .then(fn)
        .finally(() => inflight.delete(key)),
    );
  return inflight.get(key);
}
export async function scheduled(provider, task, fn) {
  let q = queues.get(provider);
  if (!q) {
    q = { active: 0, pending: [], calls: 0, failures: 0 };
    queues.set(provider, q);
  }
  if (q.pending.length >= 16) throw Error("Queue full");
  if (q.active >= 3) await new Promise((resolve) => q.pending.push(resolve));
  else q.active++;
  const start = Date.now();
  try {
    for (let i = 0; i < 2; i++) {
      q.calls++;
      try {
        return await fn();
      } catch (err) {
        q.failures++;
        if (i || ![502, 503, 504].includes(err.status)) throw err;
        await new Promise((r) => setTimeout(r, 600 + Math.random() * 400));
      }
    }
  } finally {
    if (process.env.SKILLMIRROR_LOCAL === "1")
      console.info(
        "AI usage",
        provider,
        task,
        q.calls,
        q.failures,
        Date.now() - start,
      );
    if (q.pending.length) q.pending.shift()();
    else q.active--;
  }
}
