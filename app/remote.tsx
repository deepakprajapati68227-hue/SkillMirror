import { useEffect, useState } from "react";
const api = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/";
let features: Promise<Record<string, string | boolean>> | undefined;
export function useFeature(name: string) {
  const [value, set] = useState<string | boolean>(false);
  useEffect(() => {
    features ??= fetch(api + "features", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    features.then((data) => set(data[name] || false));
  }, [name]);
  return value;
}
export function Feedback({
  body,
}: {
  body: { task: string; [key: string]: unknown };
}) {
  const model = useFeature(body.task);
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  if (!model) return null;
  async function send() {
    wait(true);
    try {
      const res = await fetch(api + "coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw Error();
      set((await res.json()).message);
    } catch {
      set("AI feedback unavailable. Your local results are still here.");
    } finally {
      wait(false);
    }
  }
  return (
    <section>
      <p>
        Send these{" "}
        {body.task === "interview"
          ? "interview answers"
          : "preferences and skill results"}{" "}
        for optional AI feedback. Leave out personal details.
      </p>
      <button className="choice" disabled={busy} onClick={send}>
        {busy ? "Reviewing…" : "Get AI feedback"}
      </button>
      <p role="status" style={{ whiteSpace: "pre-wrap" }}>
        {message}
      </p>
    </section>
  );
}
export function Backup() {
  const available = useFeature("database");
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  if (!available) return null;
  async function run(method: string) {
    if (
      method === "GET" &&
      !confirm("Replace your local progress with the saved backup?")
    )
      return;
    if (
      method === "DELETE" &&
      !confirm("Delete the cloud backup? Local progress will remain.")
    )
      return;
    wait(true);
    try {
      const data =
        method === "PUT"
          ? JSON.stringify({
              learning: JSON.parse(localStorage.getItem("learningV1") || "{}"),
              store: JSON.parse(
                localStorage.getItem("skillmirror-v1") || "null",
              ),
              answers: JSON.parse(localStorage.getItem("discovery2") || "[]"),
              scores: JSON.parse(localStorage.getItem("trials2") || "{}"),
              courses: JSON.parse(localStorage.getItem("coursesV1") || "{}"),
              discoveryV3: JSON.parse(
                localStorage.getItem("discoveryV3") || "[]",
              ),
              bookmarks: JSON.parse(
                localStorage.getItem("bookmarksV1") || "[]",
              ),
            })
          : undefined;
      const result = await fetch(api + "progress", {
        method,
        headers: { "Content-Type": "application/json" },
        body: data,
        cache: "no-store",
      });
      if (result.status === 404) {
        set("No backup found for this browser.");
        return;
      }
      if (!result.ok) throw Error();
      if (method === "GET") {
        const saved = await result.json();
        for (const [k, v] of Object.entries({
          "skillmirror-v1": saved.store,
          learningV1: saved.learning || {},
          discovery2: saved.answers,
          trials2: saved.scores,
          coursesV1: saved.courses || {},
          discoveryV3: saved.discoveryV3 || [],
          bookmarksV1: saved.bookmarks || [],
        }))
          localStorage.setItem(k, JSON.stringify(v));
        location.reload();
      } else set(method === "PUT" ? "Progress saved." : "Backup deleted.");
    } catch {
      set("Could not complete that action. Check storage and connectivity.");
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>Progress backup</summary>
      <p>
        Back up your plans, completed tasks, answers and scores online.
        Restoring requires this browser’s private cookie. Saving replaces the
        previous backup.
      </p>
      {["Save backup", "Restore", "Delete backup"].map((label, i) => (
        <button
          key={label}
          disabled={busy}
          className="choice"
          onClick={() => run(["PUT", "GET", "DELETE"][i])}
        >
          {label}
        </button>
      ))}
      <small role="status">{message}</small>
    </details>
  );
}
