import { Trophy, LockKeyhole, Medal } from "lucide-react";
import { Art, Mentor } from "./Enrich";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { date, plus, type Session, type History } from "./plan";
import type { State } from "./portal";
import { stopsFor } from "./road";

const readable = (d: string) =>
  date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export function homePlan(plan: Session[], log: History, now: string) {
  const remaining = plan.filter((s) => s.tasks.some((t) => !log[t.id]));
  const today = plan.find((s) => s.d === now);
  const next = remaining.find((s) => s.d >= now) ?? remaining[0];
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = plus(now, i),
      session = plan.find((s) => s.d === d);
    const done = session?.tasks.filter((t) => log[t.id]).length ?? 0;
    return {
      d,
      session,
      done,
      status: !session
        ? d > plan.at(-1)!.d
          ? "No session"
          : "Rest day"
        : done === session.tasks.length
          ? "Done"
          : done + " of " + session.tasks.length + " tasks",
    };
  });
  return { today, next, week };
}

type Props = {
  state: State;
  profile: Record<string, string>;
  demo: boolean;
  plan: Session[];
  now: string;
  modules: string[][];
  count: number;
  tab: (n: number) => void;
  go: (d: string) => void;
  edit: () => void;
};
export function Dashboard({
  state,
  profile,
  demo,
  plan,
  now,
  modules,
  count,
  tab,
  go,
  edit,
}: Props) {
  const { active, plans } = state.store,
    { log } = plans[active];
  const { today, next, week } = homePlan(plan, log, now);
  const [offset, select] = useState(0);
  const day = week[offset];
  const tasks = day.session?.tasks ?? [];
  const upcoming = next?.tasks.find((t) => !log[t.id]);
  const stops = stopsFor(plan, modules, log);
  const finished = stops.filter((x) => x.finished).length;
  const target = stops.find((x) => !x.finished);
  const total = plan.reduce((n, s) => n + s.tasks.length, 0);
  const completed = plan.reduce(
    (n, s) => n + s.tasks.filter((t) => log[t.id]).length,
    0,
  );
  const attempts = state.scores[active] || [];
  const saved = state.bookmarks.filter((k) =>
    k.startsWith(active + ":"),
  ).length;
  const answered = state.discoveryV3.length,
    totalQuestions = state.learning?.discoverySize || (answered ? 20 : 24);
  const badges: [string, string, boolean][] = [
    [
      "First step",
      "Finish one lesson",
      plan.some((d) => d.tasks.length && d.tasks.every((t) => log[t.id])),
    ],
    ["Consistent learner", "Keep a seven-day streak", count >= 7],
    [
      "Career explorer",
      "Preview five careers",
      (state.learning?.recent?.length || 0) >= 5,
    ],
    [
      "Quiz master",
      "Get ten correct answers",
      (state.learning?.attempts || []).some((a) => !a.self && a.correct === 10),
    ],
    [
      "Interview ready",
      "Finish five interviews",
      (state.learning?.interviewsDone || 0) >= 5,
    ],
    ["Milestone achieved", "Complete a roadmap stop", finished > 0],
  ];
  const onBreak = next && next.d > now;
  const hint = !next
    ? "You finished every task!"
    : next.d < now
      ? "Catch up · " + readable(next.d)
      : onBreak
        ? (today ? "Today’s work is done" : "Rest day today") +
          " · Next up " +
          readable(next.d)
        : "Your next task · 30 min";
  const firstVisit =
    active === "Data Science" &&
    Object.keys(plans).length === 1 &&
    !completed &&
    !saved &&
    !attempts.length;
  const careers = (
    <section className="homeCareers">
      <h2>
        {firstVisit ? "Where would you like to start?" : "Explore your options"}
      </h2>
      <div>
        <button className="choice journey" onClick={() => tab(3)}>
          <Art id="compass" />
          <span>
            {answered >= totalQuestions
              ? "View my career matches"
              : answered
                ? "Continue discovery"
                : "Discover my ideal career"}
            <small>
              {answered >= totalQuestions
                ? "Review your matches"
                : answered
                  ? answered + " of " + totalQuestions + " questions answered"
                  : "Find out which jobs fit you"}
            </small>
          </span>
          <ArrowRight />
        </button>
        <button className="choice journey" onClick={() => tab(7)}>
          <Art id="graduation_cap" />
          <span>
            Choose my own career<small>Pick a path or build a new plan</small>
          </span>
          <ArrowRight />
        </button>
      </div>
    </section>
  );
  return (
    <div className="dashboard">
      <div className="hello">
        <div>
          <small>
            {demo
              ? "Demo profile · Saved in this browser"
              : profile.degree + " · " + profile.branch}
          </small>
          <h1>
            Welcome, {profile.name.trim().split(/\s+/)[0]}!
            <span className="smEmoji smWave" aria-hidden="true">
              👋
            </span>
          </h1>
        </div>
        <button className="streakLink" onClick={() => tab(8)}>
          <Art id="fire" size={25} />
          {count} day streak
          <ChevronRight size={16} />
        </button>
      </div>
      {firstVisit && careers}
      <details className="atlasBadges">
        <summary>
          <Medal size={23} /> Achievements · {badges.filter((x) => x[2]).length}{" "}
          of {badges.length} earned
        </summary>
        <ul>
          {badges.map(([name, desc, earned]) => (
            <li key={name} data-earned={earned}>
              {earned ? <Trophy /> : <LockKeyhole size={18} />}
              <span>
                {name}
                <small>{desc}</small>
              </span>
            </li>
          ))}
        </ul>
        {finished > 0 && (
          <p>
            Topics completed ·{" "}
            {stops
              .filter((x) => x.finished)
              .slice(-3)
              .map((x) => x.name)
              .join(" · ")}
          </p>
        )}
        <p>Next milestone · {target?.name || "All topics completed"}</p>
      </details>
      <div className="homeGrid">
        <section className="nextLesson">
          <div className="lessonIntro">
            <b>
              {firstVisit ? "Starter plan · " : ""}
              {active}
            </b>
            <p>{hint}</p>
            <h2>
              {upcoming?.title ?? "You reached the summit"}
              {!upcoming && (
                <span className="smEmoji" aria-hidden="true">
                  🏔️
                </span>
              )}
            </h2>
            {upcoming && (
              <span>
                {upcoming.topic} · {upcoming.kind} ·{" "}
                {(next?.tasks.filter((t) => !log[t.id]).length ?? 0) * 30} min
                left
              </span>
            )}
            <div className="homeActions">
              <button
                className="primary"
                onClick={() => (next ? go(next.d) : tab(8))}
              >
                {!next
                  ? "See my progress"
                  : onBreak
                    ? "Preview next session"
                    : next.d < now
                      ? "Catch up"
                      : "Open my day"}
                <ArrowRight size={17} />
              </button>
              <button onClick={() => tab(1)}>See my road</button>
            </div>
          </div>
        </section>
        <section className="homePanel homeGoal">
          <div className="homeLine">
            <h2>Your journey</h2>
            <button onClick={() => tab(8)}>
              Progress <ChevronRight size={16} />
            </button>
          </div>
          <div className="goalStats">
            <div
              className="goalRing"
              style={
                {
                  "--amount": (completed / total) * 360 + "deg",
                } as React.CSSProperties
              }
            >
              <strong>{Math.floor((100 * completed) / total)}%</strong>
            </div>
            <div>
              <b>
                {finished} of {stops.length} stops
              </b>
              <p>
                {completed} of {total} tasks done
              </p>
            </div>
          </div>
          <button className="goalNext" onClick={() => tab(1)}>
            <Art id={target ? "triangular_flag" : "trophy"} />
            <span>
              <small>{target ? "Next milestone" : "All stops complete"}</small>
              <b>{target?.name ?? active}</b>
              {target && (
                <small>
                  {target.total - target.done}{" "}
                  {target.total - target.done === 1 ? "task" : "tasks"} left
                  here
                </small>
              )}
            </span>
          </button>
        </section>
        <section className="homePanel agenda">
          <div className="homeLine">
            <h2>Your next 7 days</h2>
            <button onClick={edit}>
              <SlidersHorizontal size={16} /> Edit plan
            </button>
          </div>
          <div className="agendaDays" role="group" aria-label="Choose a day">
            {week.map(({ d, session, status }, i) => (
              <button
                key={d}
                aria-pressed={i === offset}
                aria-label={readable(d) + ", " + status}
                data-rest={!session}
                onClick={() => select(i)}
              >
                <span>
                  {i === 0
                    ? "Today"
                    : date(d).toLocaleDateString("en-GB", { weekday: "short" })}
                </span>
                <b>{date(d).getDate()}</b>
                {status === "Done" ? <Check size={14} /> : <i />}
              </button>
            ))}
          </div>
          <div className="agendaNote" aria-live="polite" key={day.d}>
            <div>
              <small>
                {readable(day.d)} · {day.status}
                {tasks.length > 0 ? " · " + tasks.length * 30 + " min" : ""}
              </small>
              <b>
                {tasks.find((t) => !log[t.id])?.title ??
                  (tasks.length
                    ? "All done for this day"
                    : day.status === "Rest day"
                      ? "A day off. Enjoy it!"
                      : "No more study days planned")}
                {day.status === "Rest day" && (
                  <span className="smEmoji" aria-hidden="true">
                    ☕
                  </span>
                )}
              </b>
            </div>
            {tasks.length > 0 && (
              <button onClick={() => go(day.d)}>
                {offset ? "Preview" : "Open"}
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </section>
        <section className="homePanel shortcuts">
          <h2>Keep practising</h2>
          <button onClick={() => tab(4)}>
            <Art id="bullseye" />
            <span>
              <b>Skill check</b>
              <small>
                {attempts.length
                  ? attempts.at(-1)
                    ? "Last check correct · Try another"
                    : "Try a fresh question"
                  : "Try a short question"}
              </small>
            </span>
            <ChevronRight />
          </button>
          <button onClick={() => tab(2)}>
            <Art id="books" />
            <span>
              <b>Lessons</b>
              <small>
                {saved
                  ? saved + " saved for this path"
                  : "Watch a video or read a guide"}
              </small>
            </span>
            <ChevronRight />
          </button>
          <button onClick={() => tab(5)}>
            <Art id="microphone" />
            <span>
              <b>Mock interview</b>
              <small>Practise with Nia or Mira</small>
            </span>
            <ChevronRight />
          </button>
        </section>
      </div>

      <Mentor
        key={active + target?.name}
        role={active}
        topic={target?.name || modules.at(-1)![0]}
        now={now}
        log={log}
      />
      {!firstVisit && careers}
    </div>
  );
}
