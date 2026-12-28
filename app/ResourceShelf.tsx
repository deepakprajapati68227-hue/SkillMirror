import { useState, useContext, createContext, useEffect, useRef } from "react";
import { useFeature } from "./remote";
import { asset } from "./showcase";
type Item = { kind: string; url: string; title: string; channel?: string };
export const Reader = createContext({ id: "demo", level: "Beginner" });
const requests = new Map<string, Promise<Item[]>>();
function retrieve(body: string) {
  if (!requests.has(body)) {
    const request = fetch(asset("api/resources"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    })
      .then(async (r) => {
        if (!r.ok) throw Error(String(r.status));
        const data = await r.json();
        if (!data.items.length) requests.delete(body);
        return data.items as Item[];
      })
      .catch((e) => {
        requests.delete(body);
        throw e;
      });
    if (requests.size >= 80) requests.delete(requests.keys().next().value!);
    requests.set(body, request);
  }
  return requests.get(body)!;
}
type Preferences = { duration: string; language: string; free: boolean };
const defaults = { duration: "any", language: "English", free: true };
function get<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? initial;
  } catch {
    return initial;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
export function ResourceShelf({
  role,
  topic,
  baseId,
  guide,
}: {
  role: string;
  topic: string;
  baseId: string;
  guide: string;
}) {
  const user = useContext(Reader),
    prefix = "sm.links." + user.id + ".",
    key = prefix + role + "." + topic;
  const ref = useRef<HTMLDivElement>(null),
    available = useFeature("resources");
  const [prefs, set] = useState<Preferences>(defaults),
    [loaded, ready] = useState(false),
    [results, list] = useState<Item[]>([]),
    [saved, store] = useState<Item[]>([]),
    [ratings, rate] = useState<Record<string, string>>({}),
    [status, notice] = useState(""),
    [offset, move] = useState(0),
    [request, search] = useState(0);
  useEffect(() => {
    set(get(prefix + "prefs", defaults));
    rate(get(key + "ratings", {}));
    store(get(key + "saved", []));
    ready(true);
  }, [key]);
  const body = JSON.stringify({ role, topic, level: user.level, ...prefs });
  useEffect(() => {
    if (!available || !loaded || (!request && baseId && guide)) return;
    let active = true,
      started = false;
    function run() {
      if (started || !active) return;
      started = true;
      notice("Checking resources…");
      list([]);
      move(0);
      retrieve(body)
        .then((items) => {
          if (active) {
            list(
              items.filter(
                (x) => x.url !== guide && !x.url.endsWith("=" + baseId),
              ),
            );
            notice(
              items.length
                ? ""
                : "No close match yet. Try another language or use the searches below.",
            );
          }
        })
        .catch((e) => {
          if (active)
            notice(
              e.message === "429"
                ? "Please retry in one minute."
                : "Resource search unavailable. Try again shortly.",
            );
        });
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) run();
    });
    if (request) run();
    else if (ref.current) observer.observe(ref.current);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [request, body, available, loaded, baseId, guide]);
  const filtered = results.filter(
    (x) =>
      !["Off topic", "Broken link", "Payment required"].includes(
        ratings[x.url],
      ),
  );
  const visible = ["Video", "Guide", "Course"].flatMap((kind) => {
    const items = filtered.filter((x) => x.kind === kind);
    return items.length ? [items[offset % items.length]] : [];
  });
  function change(p: Preferences) {
    set(p);
    save(prefix + "prefs", p);
    search((n) => n + 1);
  }
  return (
    <div ref={ref} className="resourceShelf">
      {available && (
        <details>
          <summary>Learning preferences</summary>
          <div className="actions">
            <label>
              Language
              <select
                value={prefs.language}
                onChange={(e) => change({ ...prefs, language: e.target.value })}
              >
                {[
                  "English",
                  "Hindi",
                  "Gujarati",
                  "Marathi",
                  "Tamil",
                  "Spanish",
                  "French",
                  "Korean",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Video length
              <select
                value={prefs.duration}
                onChange={(e) => change({ ...prefs, duration: e.target.value })}
              >
                <option value="any">Any length</option>
                <option value="short">Under 4 min</option>
                <option value="medium">4–20 min</option>
                <option value="long">Over 20 min</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefs.free}
                onChange={(e) => change({ ...prefs, free: e.target.checked })}
              />{" "}
              Prefer free resources
            </label>
          </div>
          <small>
            Search uses the career, lesson and preferences. Check access and
            fees with the course provider.
          </small>
        </details>
      )}
      {visible.map((item) => (
        <div className="resourceRow" key={item.url}>
          <a href={item.url} target="_blank" rel="noreferrer">
            <small>
              {item.kind} · {item.channel || new URL(item.url).hostname}
            </small>
            {item.title}
          </a>
          <button
            onClick={() => {
              const next = saved.some((x) => x.url === item.url)
                ? saved.filter((x) => x.url !== item.url)
                : [...saved, item];
              store(next);
              save(key + "saved", next);
            }}
          >
            {saved.some((x) => x.url === item.url) ? "Unsave" : "Save"}
          </button>
          <select
            aria-label={"Rate " + item.title}
            value={ratings[item.url] || ""}
            onChange={(e) => {
              const next = { ...ratings, [item.url]: e.target.value };
              rate(next);
              save(key + "ratings", next);
            }}
          >
            <option value="">Feedback</option>
            {[
              "Helpful",
              "Off topic",
              "Too difficult",
              "Too basic",
              "Broken link",
              "Payment required",
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
      ))}
      {saved.length > 0 && (
        <details>
          <summary>Saved on this device ({saved.length})</summary>
          {saved.map((x) => (
            <div key={x.url}>
              <a href={x.url} target="_blank" rel="noreferrer">
                {x.title}
              </a>
              <button
                onClick={() => {
                  const next = saved.filter((y) => x.url !== y.url);
                  store(next);
                  save(key + "saved", next);
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </details>
      )}
      {status && <small role="status">{status}</small>}
      {available && (
        <button
          disabled={status === "Checking resources…"}
          onClick={() => {
            if (filtered.length > visible.length) move((n) => n + 1);
            else if (!results.length) search((n) => n + 1);
            else notice("No more close matches. Try a different preference.");
          }}
        >
          {filtered.length > visible.length
            ? "Find another resource"
            : results.length
              ? "Check alternatives"
              : "Find learning resources"}
        </button>
      )}
    </div>
  );
}
