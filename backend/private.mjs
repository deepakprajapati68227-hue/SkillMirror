import { join } from "node:path";
import { homedir } from "node:os";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
export const folder = join(homedir(), ".skillmirror");
export const file = join(
  folder,
  createHash("sha256").update(process.cwd()).digest("hex") + ".json",
);
export const fields = [
  "DATABASE_URL",
  "GROQ_API_KEY",
  "GROQ_BACKUP_API_KEY",
  "GROQ_DISCOVERY_API_KEY",
  "GEMINI_API_KEY",
  "GROQ_MODEL",
  "GEMINI_MODEL",
];
export function load() {
  if (process.env.SKILLMIRROR_LOCAL !== "1") return;
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return;
    throw Error("Local configuration unreadable");
  }
  for (const k of fields)
    if (data[k] && !process.env[k]) process.env[k] = data[k];
}
load();
