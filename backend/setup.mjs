import { folder, file, fields } from "./private.mjs";
import { mkdir, writeFile, rename, chmod } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import pg from "pg";
const input = process.stdin,
  output = process.stdout;
async function secret() {
  if (!input.isTTY) throw Error();
  input.setRawMode(true);
  output.write(
    "Paste any of GROQ_API_KEY, GROQ_BACKUP_API_KEY, GROQ_DISCOVERY_API_KEY, GEMINI_API_KEY or DATABASE_URL as NAME=value lines. Input is hidden. Press Ctrl+D to finish or Ctrl+C to cancel.\n",
  );
  try {
    return await new Promise((resolve, reject) => {
      let data = "";
      function read(chunk) {
        const s = chunk.toString();
        if (s.includes("\x03")) return reject(Error());
        data += s.split("\x04")[0];
        if (data.length > 16384) return reject(Error());
        if (s.includes("\x04")) resolve(data);
      }
      input.on("data", read);
    });
  } finally {
    input.removeAllListeners("data");
    input.setRawMode(false);
    input.pause();
  }
}
async function list(label, url, headers) {
  try {
    const response = await fetch(url, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      console.log(label, "model list HTTP", response.status);
      return [];
    }
    const data = await response.json();
    const ids = (data.models || data.data || [])
      .filter(
        (m) =>
          !m.supportedGenerationMethods ||
          m.supportedGenerationMethods.includes("generateContent"),
      )
      .map((m) => (m.id || m.name || "").replace(/^models\//, ""))
      .filter((x) => /^[a-z0-9._:/-]{1,120}$/i.test(x));
    console.log(label, ids.length, "model IDs returned");
    return ids;
  } catch {
    console.log(label, "model listing unavailable");
    return [];
  }
}
async function setup() {
  const block = await secret();
  const lines = block
    .split(/\r\n?|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const data = {};
  for (const line of lines) {
    const match = line.match(/^(\w+)\s*=\s*(.+)$/);
    if (match && fields.includes(match[1])) data[match[1]] = match[2];
  }
  const keys = lines.filter((line) => /^gsk_[a-zA-Z0-9_-]+$/.test(line));
  data.GROQ_API_KEY ||= keys[0];
  data.GROQ_BACKUP_API_KEY ||= keys[1];
  data.GEMINI_API_KEY ||= block.match(/(?:AIza|AQ\.)[a-zA-Z0-9._-]+/)?.[0];
  data.DATABASE_URL ||= block.match(/postgresql:\/\/[^\s]+/)?.[0];
  if (!data.GROQ_API_KEY && !data.GEMINI_API_KEY && !data.DATABASE_URL)
    throw Error();
  const db = data.DATABASE_URL ? new URL(data.DATABASE_URL) : null;
  if (
    db &&
    (!db.hostname.endsWith(".neon.tech") || db.protocol !== "postgresql:")
  )
    throw Error();
  const rl = createInterface({ input, output });
  try {
    const auth = (key) => ({ Authorization: "Bearer " + key });
    const groq = "https://api.groq.com/openai/v1/models";
    const [g, b, m] = await Promise.all([
      data.GROQ_API_KEY ? list("Groq", groq, auth(data.GROQ_API_KEY)) : [],
      data.GROQ_BACKUP_API_KEY
        ? list("Groq backup", groq, auth(data.GROQ_BACKUP_API_KEY))
        : [],
      data.GEMINI_API_KEY
        ? list(
            "Gemini",
            "https://generativelanguage.googleapis.com/v1beta/models",
            { "x-goog-api-key": data.GEMINI_API_KEY },
          )
        : [],
    ]);
    if (db) {
      const client = new pg.Client({
        host: db.hostname,
        port: 5432,
        database: decodeURIComponent(db.pathname.slice(1)),
        user: decodeURIComponent(db.username),
        password: decodeURIComponent(db.password),
        ssl: { rejectUnauthorized: true },
        enableChannelBinding: true,
        connectionTimeoutMillis: 9000,
        statement_timeout: 5000,
      });
      client.on("error", () => {});
      try {
        await client.connect();
        const { rows } = await client.query(
          "SELECT to_regclass('public.skillmirror_progress') IS NOT NULL AS ready",
        );
        console.log(
          "Neon connected.",
          rows[0].ready
            ? "Table found."
            : "Run npm run migrate before saving progress.",
        );
      } catch {
        console.log("Neon connection check failed.");
      } finally {
        await client.end().catch(() => {});
      }
    }
    for (const [key, ids, re] of [
      [
        "GROQ_MODEL",
        g.filter((x) => !b.length || b.includes(x)),
        /gpt-oss-20b|llama-3.3/i,
      ],
      ["GEMINI_MODEL", m, /flash/i],
    ]) {
      if (!data[key.replace("_MODEL", "_API_KEY")]) continue;
      const choices = ids.filter((x) => re.test(x));
      console.log(
        key,
        "options:",
        (choices.length ? choices : ids).slice(0, 8).join(", ") ||
          "check provider console",
      );
      const value =
        data[key] ||
        (
          await rl.question("Exact model ID (blank disables this provider) ")
        ).trim();
      if (value && !/^[\w.:/-]{1,120}$/.test(value)) throw Error();
      data[key] = value;
    }
    if (
      (
        await rl.question(
          "Save private settings for this project, replacing any previous local setup? [y/N] ",
        )
      )
        .trim()
        .toLowerCase() !== "y"
    )
      return;
    await mkdir(folder, { recursive: true, mode: 0o700 });
    if (process.platform !== "win32") await chmod(folder, 0o700);
    const tmp = file + "." + randomUUID();
    await writeFile(tmp, JSON.stringify(data), { mode: 0o600, flag: "wx" });
    await rename(tmp, file);
    console.log(
      "Settings saved outside the project. Run npm start after building.",
    );
  } finally {
    rl.close();
  }
}
setup().catch(() => {
  console.error(
    "Setup canceled or unsuccessful. No credential values displayed.",
  );
  process.exitCode = 1;
});
