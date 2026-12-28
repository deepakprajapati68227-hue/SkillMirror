"use client";
import { Explore } from "./Explorer";
import { AshaPortrait } from "./AshaPortrait";
import { Practice } from "./Practice";
import { Flight } from "./Playground";
import { stopsFor } from "./road";
import { Burst } from "./Playground";
import { Study, PathDial } from "./Study";
import { activityName } from "./activities";
import Mira from "./Mira";
import { labels, rememberPage } from "./portal";
import { Revision, Weekly } from "./Revision";
import { Jobs, Focus } from "./Jobs";
import type { Job } from "./learning";
import { Dashboard } from "./home";
import { useState, useEffect, useRef } from "react";
import {
  Flame,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Clock3,
  SlidersHorizontal,
  BookOpen,
  X,
  CalendarDays,
  ArrowRight,
} from "lucide-react";
import { Road, Milestones } from "./road";
import { catalog } from "./catalog";
import {
  day,
  date,
  plus,
  schedule,
  streak,
  Settings,
  RecordPlan,
  studyPlan,
  reschedule,
} from "./plan";
import { Portal, Bar, install, Course, State, originals } from "./portal";
import { Discover } from "./survey";
const format = (s: string) =>
  date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
import { Backup } from "./remote";
import { Studio, Media, video } from "./studio";

type Store = { active: string; plans: Record<string, RecordPlan> };
function forecast(p: Settings, a = schedule(p)) {
  const last = a[a.length - 1];
  return (
    <p>
      {a.length} study days ·{" "}
      {a.reduce((sum, s) => sum + s.tasks.length, 0) / 2} hours · Ends{" "}
      {format(last.d)} {date(last.d).getFullYear()}{" "}
      {last.extra && (
        <strong>
          {" "}
          — Extended to fit 48 study hours. Add more time to finish sooner.
        </strong>
      )}
    </p>
  );
}
export default function Home() {
  return (
    <Portal>
      {(user, state, update, end, start) => (
        <Workspace
          key={user.id}
          user={user}
          state={state}
          update={update}
          end={end}
          start={start}
        />
      )}
    </Portal>
  );
}
function Workspace({ user, state, update, end, start }) {
  const [review, prepare] = useState<{ text: string } | null>(null);
  const [lesson, revise] = useState(""),
    [target, aim] = useState<Job>();
  const store: Store = state.store;
  const [now, time] = useState(day()),
    [selected, select] = useState(""),
    [view, setView] = useState(start),
    [draft, edit] = useState<Settings>(),
    [query, search] = useState(""),
    [savedOnly, filterSaved] = useState(false),
    [suggestion, suggest] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const profile = user.profile;
  function tab(n: number) {
    revise("");
    aim(undefined);
    filterSaved(false);
    prepare(null);
    rememberPage(user.id,n);
    setView(n);
    select("");
    search("");
    suggest("");
    window.scrollTo(0, 0);
  }
  function save(store: Store) {
    update({ ...state, store });
  }
  function choose(role: string, course?: Course) {
    if (course) install(role, course);
    const courses = course
      ? { ...state.courses, [role]: course }
      : state.courses;
    update({
      ...state,
      courses,
      store: {
        active: role,
        plans: {
          ...plans,
          [role]: plans[role] || { p: { ...p, role, start: now }, log: {} },
        },
      },
    });
    tab(1);
  }
  useEffect(() => {
    const timer = setInterval(() => time(day()), 10000);
    return () => clearInterval(timer);
  }, []);
  const { active, plans } = store,
    { p, log } = plans[active],
    plan = studyPlan(plans[active]),
    modules = catalog[active];
  const idx = Math.max(
      0,
      plan.findIndex((s) => s.d >= (selected || now)),
    ),
    i = (selected || now) > plan.at(-1)!.d ? plan.length - 1 : idx;
  const { d, tasks } = plan[i],
    done = tasks.filter((t) => log[t.id]).length,
    complete = done === tasks.length;
  const pct = Math.round(
      (Object.keys(log).length /
        plan.reduce((sum, s) => sum + s.tasks.length, 0)) *
        100,
    ),
    count = streak(plan, log, now);
  function go(s: string) {
    tab(0);
    select(s);
    window.scrollTo(0, 0);
  }
  function change(role: string) {
    edit(plans[role]?.p || { ...p, role, start: now });
    dialog.current?.showModal();
  }
  const prev = draft && plans[draft.role],
    reset = prev && JSON.stringify(prev.p) !== JSON.stringify(draft);
  const first = Math.min(Math.max(i - 2, 0), Math.max(0, plan.length - 7));
  return (
    <>
      <Bar
        name={profile.name}
        isDemo={user.id === "demo"}
        view={view}
        go={tab}
        end={end}
      />
      <Mira
        key={active}
        role={active}
        review={review}
        page={labels[view]}
        progress={Math.max(0, Math.min(100, pct))}
        jump={tab}
        topic={
          modules[
            (view === 0 ? tasks : plan.flatMap((s) => s.tasks)).find(
              (t) => !log[t.id],
            )?.module ??
              tasks[0]?.module ??
              0
          ][0]
        }
      />
      <main key={view} className="wrap workspace">
        {![3, 6, 7, 9, 13, 14, 15].includes(view) && (
          <section className="hero">
            <button className="path" onClick={() => change(active)}>
              {active} <ChevronDown size={16} />
            </button>

            <div className="meta">
              <CalendarDays />
              {p.months} months <Clock3 />
              {p.hours} h / day
            </div>
            <button className="edit" onClick={() => change(active)}>
              <SlidersHorizontal size={16} /> Edit plan
            </button>
          </section>
        )}
        {view === 12 ? (
          <Revision
            state={state}
            update={update}
            now={now}
            plan={plan}
            lesson={lesson}
          />
        ) : view >= 13 ? (
          <Jobs
            key={view}
            state={state}
            update={update}
            view={view}
            profile={profile}
            tab={tab}
            plan={plan}
            interview={(j) => {
              tab(5);
              aim(j);
            }}
          />
        ) : view === 6 ? (
          <>
            <Dashboard
              state={state}
              profile={profile}
              demo={user.id === "demo"}
              plan={plan}
              now={now}
              modules={modules}
              count={count}
              tab={tab}
              go={go}
              edit={() => change(active)}
            />
            <Weekly state={state} now={now} tab={tab} />
          </>
        ) : view === 7 ? (
          <Explore
            update={update}
            key={suggestion}
            initialTitle={suggestion}
            profile={profile}
            choose={choose}
            state={state}
          />
        ) : view === 9 ? (
          <section className="hub">
            <h1 style={{ display: "flex", alignItems: "center", gap: 16 }}>
              {user.id === "demo" && <AshaPortrait size={80} />}
              My profile
            </h1>
            {Object.entries({
              ...profile,
              email: user.email || "Demo profile",
            }).map(([label, v]) => (
              <div className="profileField" key={label}>
                <small>{label.replace(/([a-z])([A-Z])/g, "$1 $2")}</small>
                <b>{String(v)}</b>
              </div>
            ))}
            <button onClick={end}>Log out</button>
          </section>
        ) : view === 8 ? (
          <section className="hub">
            <h1>My progress</h1>
            <p>
              {count} day streak · {Object.keys(log).length} study blocks
              complete · {pct}% of this path
            </p>
            <progress value={pct} max="100" />
            <Milestones plan={plan} log={log} modules={modules} />
            <h2>Skill checks</h2>
            <p>
              {(state.scores[active] || []).filter(Boolean).length} correct
              across {(state.scores[active] || []).length} attempts
            </p>
            {plans[active].attemptsV1
              ?.slice()
              .reverse()
              .map((a) => (
                <div className="choice" key={a.question}>
                  {a.date} · {a.criterion} · {a.correct ? "Correct" : "Review"}
                  {a.hint ? " with hint" : ""}
                </div>
              ))}
            <button onClick={() => tab(4)}>Take a skill check</button>
          </section>
        ) : view === 11 ? (
          <Practice
            key={active}
            role={active}
            modules={modules}
            initial={tasks[0].module}
            level={profile.level}
            tab={tab}
          />
        ) : view === 3 ? (
          <Discover
            profile={profile}
            state={state}
            update={update}
            choose={(role) => {
              {
                tab(7);
                suggest(role);
              }
            }}
          />
        ) : view === 4 || view === 5 ? (
          <Studio
            completedInterview={() =>
              update({
                ...state,
                learning: {
                  ...state.learning,
                  interviewsDone: (state.learning?.interviewsDone || 0) + 1,
                },
              })
            }
            job={target?.fit}
            prepare={(text) => prepare({ text })}
            key={view + active}
            mode={view}
            role={active}
            open={tab}
            recordPlan={plans[active]}
            scores={state.scores}
            course={state.courses[active]}
            updatePlan={(value, scores) =>
              update({
                ...state,
                scores,
                store: { active, plans: { ...plans, [active]: value } },
              })
            }
            showDay={go}
          />
        ) : view === 0 ? (
          <div className="columns">
            <article>
              <div className="line">
                <h2>{d === now ? "Today’s plan" : "Study plan"}</h2>
                <div className="line">
                  <button
                    aria-label="Previous study day"
                    disabled={!i}
                    onClick={() => go(plan[i - 1].d)}
                  >
                    <ChevronLeft />
                  </button>
                  <b>{format(d)}</b>
                  <button
                    aria-label="Next study day"
                    disabled={i === plan.length - 1}
                    onClick={() => go(plan[i + 1].d)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
              <div className="days">
                {plan.slice(first, first + 7).map((s) => (
                  <button
                    key={s.d}
                    className={s.d === d ? "chosen" : ""}
                    onClick={() => select(s.d)}
                  >
                    <small>{week[date(s.d).getDay()]}</small>
                    {s.tasks.every((t) => log[t.id]) ? (
                      <Check />
                    ) : (
                      date(s.d).getDate()
                    )}
                  </button>
                ))}
              </div>
              {d !== now && (
                <p>
                  {d > now
                    ? "Preview only. Future tasks unlock on their study date."
                    : "Catch up anytime. Late work counts toward progress only."}{" "}
                  <button onClick={() => select("")}>
                    Return to current plan
                  </button>
                </p>
              )}
              <div className="dayBrief">
                <h3>
                  Day {i + 1} / {tasks[0].topic}
                </h3>
                <small aria-live="polite">
                  {done} of {tasks.length} done
                </small>
              </div>
              <Study
                key={active + d}
                role={active}
                tasks={tasks}
                log={log}
                preview={d > now}
                retry={() => tab(4)}
                toggle={(id) => {
                  const next = { ...log };
                  if (next[id]) delete next[id];
                  else next[id] = day();
                  save({
                    active,
                    plans: {
                      ...plans,
                      [active]: { ...plans[active], log: next },
                    },
                  });
                }}
              />
              {!complete && d <= now && (
                <small>
                  Finish these activities to unlock the 10-question revision
                  quiz.
                </small>
              )}
              {complete && (
                <section className="learnNote">
                  <h3 className="sessionWin" role="status">
                    <Burst />
                    Session complete.{" "}
                    {d === now ? count + " day streak!" : "Progress saved."}
                  </h3>
                  <button
                    className="primary"
                    onClick={() => {
                      tab(12);
                      revise(d);
                    }}
                  >
                    Start revision · 10 questions
                  </button>
                  <small>Optional · Keep studying whenever you’re ready.</small>
                </section>
              )}
            </article>
            <aside className="studyAside">
              <h3>Path progress</h3>
              <div className="dialRow">
                <PathDial percent={pct} />
                <div>
                  <b>
                    {plan.filter((s) => s.tasks.every((t) => log[t.id])).length}{" "}
                    of {plan.length} days
                  </b>
                  <small>
                    Finish by {format(plan.at(-1)!.d)}{" "}
                    {date(plan.at(-1)!.d).getFullYear()}
                  </small>
                </div>
              </div>
              <button className="link" onClick={() => tab(4)}>
                Take a skill check <ArrowRight size={16} />
              </button>
              <hr />
              {i < plan.length - 1 && <h3>Coming up</h3>}
              {plan.slice(i + 1, i + 4).map((s) => {
                const t = s.tasks.find((t) => !log[t.id]) ?? s.tasks[0];
                return (
                  <button
                    className="nextDate"
                    key={s.d}
                    onClick={() => go(s.d)}
                  >
                    <time dateTime={s.d}>{format(s.d)}</time>
                    <span>
                      {activityName(t)}
                      <small>
                        {s.tasks.every((t) => log[t.id])
                          ? "Complete"
                          : t.kind === "Learn"
                            ? t.topic
                            : t.title}
                      </small>
                    </span>
                  </button>
                );
              })}
              <button className="link" onClick={() => tab(1)}>
                Full roadmap <ArrowRight size={17} />
              </button>
              <hr />
              <details className="streakHelp">
                <summary>
                  <Flame size={17} /> {count} day streak
                </summary>
                Finish each day's work on time to build your streak. Rest days
                keep it going.
              </details>
              {user.id === "demo" && (
                <small>Back up your progress before switching browsers.</small>
              )}
              {user.id === "demo" ? (
                <Backup />
              ) : (
                <small>Progress syncs to your account.</small>
              )}
            </aside>
          </div>
        ) : (
          <article>
            <h2>{view === 1 ? "Your roadmap" : "Lessons"}</h2>
            {view !== 1 && (
              <Flight
                key={active}
                stops={stopsFor(plan, modules, log)}
                log={log}
                go={go}
                openModule={(n) => {
                  filterSaved(false);
                  search("");
                  requestAnimationFrame(() => {
                    const el = document.querySelector<HTMLDetailsElement>(
                      "#lesson-" + n,
                    );
                    if (el) {
                      el.open = true;
                      el.scrollIntoView({ block: "start" });
                      el.querySelector("summary")?.focus({
                        preventScroll: true,
                      });
                    }
                  });
                }}
              />
            )}

            {view === 1 ? (
              <>
                {forecast(p, plan)}
                <div className="actions">
                  <button onClick={() => tab(0)}>Start studying</button>
                  <button onClick={() => tab(4)}>Check my skills</button>
                  <button onClick={() => tab(5)}>Mock interview</button>
                </div>
                <Focus state={state} update={update} tab={tab} />
                <Road
                  key={active}
                  plan={plan}
                  modules={modules}
                  log={log}
                  go={go}
                />
              </>
            ) : (
              <input
                className="search"
                placeholder="Search topics or resources"
                aria-label="Search resources"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            )}
            {view !== 1 && (
              <label>
                <input
                  type="checkbox"
                  checked={savedOnly}
                  onChange={(e) => filterSaved(e.target.checked)}
                />{" "}
                Saved only
              </label>
            )}
            {savedOnly &&
              !modules.some((_, n) =>
                state.bookmarks.includes(active + ":" + n),
              ) && <p>Save a module to find it here.</p>}
            {view !== 1 &&
              modules.map(([topic, url, ...items], n) => {
                if (savedOnly && !state.bookmarks.includes(active + ":" + n))
                  return null;

                return [topic, url, ...items, ...video(active, n)]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()) ? (
                  <details
                    key={topic}
                    id={"lesson-" + n}
                    className="resource"
                    open={!!query || savedOnly || n === tasks[0].module}
                  >
                    <summary>
                      <span>{String(n + 1).padStart(2, "0")}</span>
                      {topic}
                    </summary>
                    <div className="line">
                      <small>
                        {
                          plan
                            .flatMap((s) => s.tasks)
                            .filter((t) => t.module === n && log[t.id]).length
                        }{" "}
                        tasks complete
                      </small>
                      <button
                        aria-pressed={state.bookmarks.includes(
                          active + ":" + n,
                        )}
                        onClick={() => {
                          const id = active + ":" + n;
                          update({
                            ...state,
                            bookmarks: state.bookmarks.includes(id)
                              ? state.bookmarks.filter((x) => x !== id)
                              : [...state.bookmarks, id],
                          });
                        }}
                      >
                        {state.bookmarks.includes(active + ":" + n)
                          ? "Saved"
                          : "Save for later"}
                      </button>
                    </div>
                    <ol className="objectives">
                      {items.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ol>
                    <Media role={active} n={n} />
                  </details>
                ) : null;
              })}
            {view !== 1 &&
              !modules.some((m, n) =>
                [...m, ...video(active, n)]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()),
              ) && <p>No matching resources. Try another topic.</p>}
          </article>
        )}
      </main>
      <dialog ref={dialog}>
        {draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({
                active: draft.role,
                plans: {
                  ...plans,
                  [draft.role]: prev
                    ? reset
                      ? reschedule(prev, draft, now)
                      : prev
                    : { p: draft, log: {} },
                },
              });
              go("");
              search("");
              dialog.current?.close();
            }}
          >
            <div className="line">
              <h2>Plan your study time</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <label>
              Career path
              <select
                value={draft.role}
                onChange={(e) => change(e.target.value)}
              >
                {[
                  ...new Set([...originals, ...Object.keys(state.courses)]),
                ].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Duration
              <select
                value={draft.months}
                onChange={(e) => edit({ ...draft, months: +e.target.value })}
              >
                <option value="3">3 months</option>
                <option value="6">6 months</option>
              </select>
            </label>
            <label>
              Hours per study day
              <input
                type="number"
                required
                min=".5"
                step=".5"
                max="4"
                value={draft.hours || ""}
                onChange={(e) => edit({ ...draft, hours: +e.target.value })}
              />
            </label>
            <b>Study days</b>
            <div className="days">
              {[1, 2, 3, 4, 5, 6, 0].map((n) => (
                <button
                  type="button"
                  aria-pressed={draft.days.includes(n)}
                  key={n}
                  className={draft.days.includes(n) ? "chosen" : ""}
                  onClick={() =>
                    edit({
                      ...draft,
                      days: draft.days.includes(n)
                        ? draft.days.filter((x) => x !== n)
                        : [...draft.days, n],
                    })
                  }
                >
                  {week[n]}
                </button>
              ))}
            </div>
            {draft.days.length &&
            draft.hours >= 0.5 &&
            draft.hours <= 4 &&
            Number.isInteger(draft.hours * 2) ? (
              forecast(
                draft,
                prev ? studyPlan(reschedule(prev, draft, now)) : undefined,
              )
            ) : (
              <p>
                Choose at least one day and 0.5 to 4 hours in half-hour steps.
              </p>
            )}
            {reset && Object.keys(prev.log).length > 0 && (
              <p>
                Study days through your last checkmark keep their original tasks
                and hours. Changes apply after that day.
              </p>
            )}
            <button className="primary" disabled={!draft.days.length}>
              Save plan
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
