import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const fake = randomUUID();
for (const name of [
  "GROQ_API_KEY",
  "GROQ_BACKUP_API_KEY",
  "GROQ_DISCOVERY_API_KEY",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "MISTRAL_API_KEY",
  "GROQ_MODEL",
])
  delete process.env[name];
Object.assign(process.env, {
  AWS_REGION: "us-east-1",
  AWS_BEARER_TOKEN_BEDROCK: fake,
  BEDROCK_MODEL: "demo",
});
const disabled = await import("../backend/providers.mjs?disabled");
assert.equal(disabled.provider("interview"), null);
Object.assign(process.env, {
  GROQ_API_KEY: fake,
  GROQ_BACKUP_API_KEY: randomUUID(),
  GROQ_MODEL: "demo",
});
const groq = await import("../backend/providers.mjs?groq");
assert.equal(groq.provider("discovery"), "Groq");
Object.assign(process.env, { GEMINI_API_KEY: fake, GEMINI_MODEL: "demo" });
const both = await import("../backend/providers.mjs?both");
const hosts = [];
let status = 401;
globalThis.fetch = async (url) => {
  hosts.push(new URL(url).hostname);
  const current = status;
  status = 200;
  return Response.json(
    {
      choices: [{ message: { content: "review" } }],
      candidates: [{ content: { parts: [{ text: "suggestion" }] } }],
    },
    { status: current },
  );
};
assert.equal(await both.coach("interview", {}), "review");
assert.deepEqual(hosts, ["api.groq.com", "api.groq.com"]);
assert.equal(await both.coach("discovery", {}), "suggestion");
assert.equal(hosts.at(-1), "generativelanguage.googleapis.com");
for (const task of ["interview", "discovery"]) {
  status = 429;
  const before = hosts.length;
  await assert.rejects(both.coach(task, {}), { status: 429 });
  assert.equal(hosts.length, before + 1);
}
console.log("Mock provider routing, backup key and rate-limit checks passed");

const discoverySecret = randomUUID();
process.env.GROQ_DISCOVERY_API_KEY = discoverySecret;
const split = await import("../backend/providers.mjs?split");
const calls = [];
globalThis.fetch = async (url, options) => {
  calls.push(options.headers.Authorization);
  return Response.json({ choices: [{ message: { content: "ok" } }] });
};
for (const task of ["adapt", "matches", "discovery"]) {
  assert.deepEqual(split.providers(task), ["Groq", "Gemini"]);
  await split.coach(task, {});
  assert.equal(calls.at(-1), "Bearer " + discoverySecret);
}
for (const task of ["mentor", "quiz", "interview", "followup"]) {
  await split.coach(task, {});
  assert.equal(calls.at(-1), "Bearer " + fake);
}
assert.equal(split.provider("fit"), "Gemini");
assert.equal(split.provider("curriculum"), "Gemini");
console.log("Dedicated discovery routing and separation passed");
process.env.MISTRAL_API_KEY = randomUUID();
const backup = await import("../backend/providers.mjs?backup");
for (const task of [
  "mentor",
  "curriculum",
  "quiz",
  "fit",
  "resume",
  "target",
  "interview",
  "followup",
  "adapt",
  "matches",
  "exercise",
  "critique",
]) {
  assert.equal(backup.providers(task).at(-1), "Mistral");
}
globalThis.fetch = async (url, opts) => {
  assert.equal(url, "https://api.mistral.ai/v1/chat/completions");
  assert.equal(
    opts.headers.Authorization,
    "Bearer " + process.env.MISTRAL_API_KEY,
  );
  const req = JSON.parse(opts.body);
  assert.equal(req.model, "mistral-small-2603");
  assert.equal(req.response_format.type, "json_object");
  assert.ok(req.max_tokens);
  return Response.json({ choices: [{ message: { content: "{}" } }] });
};
assert.equal(await backup.coach("curriculum", {}, null, null, "Mistral"), "{}");
console.log("Mistral fallback priority and request format passed");
