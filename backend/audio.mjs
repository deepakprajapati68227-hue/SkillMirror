import express from "express";
import { rateLimit } from "express-rate-limit";
export async function audio(kind, body) {
  try {
    return await groqAudio(kind, body);
  } catch (error) {
    const key = process.env.MISTRAL_API_KEY;
    if (!key) throw error;
    const speech = kind === "speech";
    const headers = { Authorization: "Bearer " + key };
    let payload;
    if (speech) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify({
        model: "voxtral-mini-tts-3-0",
        input: body,
        voice_id: "gb_jane_neutral",
        response_format: "wav",
      });
    } else {
      payload = new FormData();
      payload.set("model", "voxtral-mini-transcribe-latest");
      payload.set("file", body.get("file"));
      payload.set("language", "en");
    }
    const response = await fetch("https://api.mistral.ai/v1/audio/" + kind, {
      method: "POST",
      headers,
      body: payload,
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw Error("audio unavailable");
    const result = await response.json();
    if (!speech) return result.text?.trim().slice(0, 2500) || "";
    return checkWave(Buffer.from(result.audio_data, "base64"));
  }
}
async function groqAudio(kind, body) {
  const speech = kind === "speech";
  const key = process.env.GROQ_API_KEY;
  if (!key) throw Error("unconfigured");
  const headers = { Authorization: "Bearer " + key };
  if (speech) headers["Content-Type"] = "application/json";
  const result = await fetch("https://api.groq.com/openai/v1/audio/" + kind, {
    method: "POST",
    headers,
    body: speech
      ? JSON.stringify({
          model: "canopylabs/orpheus-v1-english",
          voice: "hannah",
          response_format: "wav",
          input: body,
        })
      : body,
    signal: AbortSignal.timeout(25000),
  });
  if (!result.ok) {
    const error = (await result.json().catch(() => null))?.error;
    throw Error(
      String(result.status) +
        " " +
        ([
          "model_terms_required",
          "model_not_found",
          "rate_limit_exceeded",
          "model_decommissioned",
          "organization_restricted",
          "invalid_api_key",
        ].includes(error?.code)
          ? error.code
          : "unavailable"),
    );
  }
  if (!speech) {
    const { segments, text } = await result.json();
    if (Array.isArray(segments) && segments.length)
      return segments
        .filter((s) => !(s.no_speech_prob > 0.7 && s.avg_logprob < -0.65))
        .map((s) => s.text.trim())
        .join(" ")
        .trim()
        .slice(0, 2500);
    return text?.trim().slice(0, 2500) || "";
  }
  return checkWave(Buffer.from(await result.arrayBuffer()));
}
function checkWave(wav) {
  if (
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE"
  )
    throw Error("invalid audio");
  return wav;
}
export function recording(data, type) {
  const form = new FormData();
  form.append("file", new Blob([data], { type }), "answer." + type.slice(6));
  form.append("model", "whisper-large-v3-turbo");
  form.append("language", "en");
  form.append("response_format", "verbose_json");
  form.append("temperature", "0");
  return form;
}
export function audioRoutes(api, origin) {
  const guard = (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.get("origin") !== origin) return res.sendStatus(403);
    next();
  };
  const formats = ["audio/webm", "audio/ogg", "audio/mp4", "audio/wav"];
  api.post(
    "/transcribe",
    guard,
    rateLimit({ windowMs: 60000, limit: 5 }),
    express.raw({ type: formats, limit: "4mb" }),
    async (req, res) => {
      const type = req.is(formats);
      if (!type || !Buffer.isBuffer(req.body) || req.body.length < 100)
        return res.sendStatus(400);
      try {
        res.json({
          text: await audio("transcriptions", recording(req.body, type)),
        });
      } catch {
        res.sendStatus(503);
      }
    },
  );
  api.post(
    "/speech",
    guard,
    rateLimit({ windowMs: 60000, limit: 15 }),
    express.json({ limit: "4kb" }),
    async (req, res) => {
      const q = req.body?.question;
      if (typeof q !== "string" || !q.trim() || q.length > 200)
        return res.sendStatus(400);
      try {
        res.type("audio/wav").send(await audio("speech", q));
      } catch {
        res.sendStatus(503);
      }
    },
  );
}
