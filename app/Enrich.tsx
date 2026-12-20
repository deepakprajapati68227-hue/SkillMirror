import { useState } from "react";
import { asset } from "./showcase";
import { useFeature } from "./remote";
import { plus, date, type History } from "./plan";
import {
  BookOpen,
  ChartNoAxesCombined,
  Compass,
  Footprints,
  Flag,
  GraduationCap,
  House,
  Map as MapIcon,
  CalendarDays,
  Mic,
  NotebookPen,
  Trophy,
  Flame,
  Star,
  Target,
  Library,
  BriefcaseBusiness,
  Lightbulb,
  UserRound,
  type LucideIcon,
} from "lucide-react";
const icons: Record<string, LucideIcon> = {
  open_book: BookOpen,
  books: Library,
  bar_chart: ChartNoAxesCombined,
  compass: Compass,
  footprints: Footprints,
  triangular_flag: Flag,
  graduation_cap: GraduationCap,
  house: House,
  world_map: MapIcon,
  calendar: CalendarDays,
  microphone: Mic,
  memo: UserRound,
  trophy: Trophy,
  fire: Flame,
  star: Star,
  bullseye: Target,
  backpack: BriefcaseBusiness,
  rocket: Lightbulb,
};
export function Art({ id, size = 36 }: { id: string; size?: number }) {
  const Icon = icons[id] || NotebookPen;
  return (
    <span className="glyph" aria-hidden style={{ width: size, height: size }}>
      <Icon size={size > 30 ? 22 : Math.min(size, 19)} strokeWidth={1.75} />
    </span>
  );
}
export function Mentor({
  role,
  topic,
  now,
  log,
}: {
  role: string;
  topic: string;
  now: string;
  log: History;
}) {
  const provider = useFeature("interview");
  const [question, set] = useState(""),
    [answer, reply] = useState(""),
    [busy, wait] = useState(false);
  const counts = Object.values(log);
  async function send() {
    wait(true);
    try {
      const r = await fetch(asset("api/coach"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "mentor", role, topic, question }),
      });
      if (!r.ok) throw Error();
      reply((await r.json()).message);
    } catch {
      reply(
        "The mentor is unavailable. Try explaining " +
          topic +
          " in three sentences and checking them against your lesson.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="homePanel coachCard">
      <div>
        <h2>
          <Art id="bar_chart" />
          Last four weeks
        </h2>
        <div className="activityGrid">
          {Array.from({ length: 28 }, (_, i) => {
            const d = plus(now, i - 27),
              n = counts.filter((x) => x === d).length,
              label =
                date(d).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                }) +
                " · " +
                n +
                " completed";
            return (
              <span
                role="img"
                aria-label={label}
                title={label}
                key={d}
                data-count={Math.min(n, 3)}
              >
                {n || ""}
              </span>
            );
          })}
        </div>
        <small>Tasks finished each day, ending today</small>
      </div>
      <div>
        <h2>
          <Art id="rocket" />
          Study mentor
        </h2>
        <b>{topic}</b>
        <p>Try teaching this topic to a friend. Where do you get stuck?</p>
        {provider && (
          <details>
            <summary>Ask a question</summary>
            <button
              onClick={() =>
                set(
                  "Suggest a small portfolio project for this topic with a checklist.",
                )
              }
            >
              Get a project idea
            </button>
            <textarea
              aria-label="Ask the mentor"
              placeholder="What would you like to understand?"
              maxLength={1200}
              value={question}
              onChange={(e) => set(e.target.value)}
            />
            <small>
              Sends your question, career and topic for AI guidance. Leave out
              personal details.
            </small>
            <button
              className="primary"
              disabled={!question.trim() || busy}
              onClick={send}
            >
              {busy ? "Thinking…" : "Ask mentor"}
            </button>
            <p role="status" style={{ whiteSpace: "pre-wrap" }}>
              {answer}
            </p>
          </details>
        )}
      </div>
    </section>
  );
}
function LectureSearch({ role, topic }: { role: string; topic: string }) {
  const enabled = useFeature("videos");
  const [items, list] = useState<
      { id: string; title: string; channel: string }[]
    >([]),
    [status, set] = useState("");
  if (!enabled) return null;
  async function search() {
    set("Looking for lectures…");
    try {
      const res = await fetch(asset("api/lectures"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, topic }),
      });
      if (!res.ok) throw Error();
      const { videos } = await res.json();
      list(videos);
      set(videos.length ? "" : "No results. Try the course links below.");
    } catch {
      set("Search unavailable. Try the course links below.");
    }
  }
  return (
    <div>
      <button
        type="button"
        disabled={status === "Looking for lectures…"}
        onClick={search}
      >
        Search YouTube for this career and topic
      </button>
      <small role="status">{status}</small>
      {items.map((v) => (
        <a
          href={"https://www.youtube.com/watch?v=" + v.id}
          key={v.id}
          className="lectureResult"
          target="_blank"
          rel="noreferrer"
        >
          <img
            src={"https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg"}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            width="112"
            height="63"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
          {v.title} · {v.channel} ↗
        </a>
      ))}
    </div>
  );
}
export function Sources({ role, topic }: { role: string; topic: string }) {
  const query = encodeURIComponent(topic + " " + role);
  return (
    <details className="sourceLinks">
      <summary>More ways to learn</summary>
      <a
        target="_blank"
        rel="noreferrer"
        href={
          "https://www.youtube.com/results?search_query=" + query + "+tutorial"
        }
      >
        Find lectures on YouTube
      </a>
      <a
        target="_blank"
        rel="noreferrer"
        href={
          "https://www.google.com/search?q=" + query + "+tutorial+documentation"
        }
      >
        Search for guides on {topic}
      </a>
      <a
        target="_blank"
        rel="noreferrer"
        href={"https://ocw.mit.edu/search/?q=" + encodeURIComponent(topic)}
      >
        Search MIT OpenCourseWare
      </a>
      <LectureSearch
        key={role + topic}
        role={role}
        topic={topic.slice(0, 180)}
      />
    </details>
  );
}
