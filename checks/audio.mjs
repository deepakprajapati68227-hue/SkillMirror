import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import { audioRoutes, audio, recording } from "../backend/audio.mjs";
delete process.env.MISTRAL_API_KEY;
const app = express();
const origin = "http://localhost:3901";
audioRoutes(app, origin);
app.use((err, req, res, next) => res.sendStatus(err.status || 500));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const request = global.fetch;
const url = "http://127.0.0.1:" + server.address().port;
let calls = 0;
process.env.GROQ_API_KEY = "test-only";
global.fetch = async (path, options) => {
  calls++;
  assert.equal(options.headers.Authorization, "Bearer test-only");
  if (path.endsWith("/speech")) {
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "canopylabs/orpheus-v1-english");
    if (payload.input === "Blocked")
      return Response.json(
        { error: { code: "model_terms_required", message: "private error" } },
        { status: 400 },
      );
    return new Response("RIFF0000WAVE");
  }
  assert.equal(options.body.get("model"), "whisper-large-v3-turbo");
  assert.equal(options.body.get("file").type, "audio/webm");
  return Response.json({ text: "An editable answer" });
};
try {
  const send = (path, body, type = "application/json", from = origin) =>
    request(url + path, {
      method: "POST",
      body,
      headers: { origin: from, "content-type": type },
    });
  const speech = (question) => send("/speech", JSON.stringify({ question }));
  assert.equal((await speech("x".repeat(201))).status, 400);
  assert.equal(
    (
      await send(
        "/transcribe",
        "x".repeat(120),
        "audio/webm",
        "https://other.example",
      )
    ).status,
    403,
  );
  assert.equal(
    (await send("/transcribe", "x".repeat(120), "text/plain")).status,
    400,
  );
  assert.equal(
    (await send("/transcribe", "x".repeat(4200000), "audio/webm")).status,
    413,
  );
  assert.equal(calls, 0);
  const wave = await speech("Test");
  assert.equal(wave.headers.get("cache-control"), "no-store");
  assert.equal(await wave.text(), "RIFF0000WAVE");
  const result = await send(
    "/transcribe",
    "x".repeat(120),
    "audio/webm;codecs=opus",
  );
  assert.deepEqual(await result.json(), { text: "An editable answer" });
  const blocked = await speech("Blocked");
  assert.equal(blocked.status, 503);
  assert.ok(!(await blocked.text()).includes("private error"));
  console.log(
    "Mock speech, transcription, origin, size and error handling passed",
  );
  process.env.MISTRAL_API_KEY = "mock-backup";
  global.fetch = async (path, options) => {
    if (path.includes("api.groq.com")) return new Response("", {status:429});
    assert.equal(new URL(path).hostname,"api.mistral.ai");
    assert.equal(options.headers.Authorization,"Bearer mock-backup");
    if (path.endsWith("/speech")) {
      assert.equal(JSON.parse(options.body).response_format,"wav");
      return Response.json({audio_data: Buffer.from("RIFF0000WAVE").toString("base64")});
    }
    assert.match(options.body.get("model"),/^voxtral/);
    assert.equal(options.body.get("file").type,"audio/webm");
    return Response.json({text:"Backup transcript"});
  };
  assert.equal((await audio("speech","Test")).toString(),"RIFF0000WAVE");
  assert.equal(await audio("transcriptions",recording("audio","audio/webm")),"Backup transcript");
  console.log("Audio backup routing passed");
} finally {
  global.fetch = request;
  server.close();
}
