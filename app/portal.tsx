"use client";
import { Reader } from "./ResourceShelf";
import { Art } from "./Enrich";
import { Wordmark } from "./showcase";

import {
  useState,
  useEffect,
  useRef,
  ReactNode,
  createContext,
  useContext,
} from "react";
import { Landing } from "./landing";
import {
  CircleHelp,
  Sun,
  Moon,
  Menu,
  X,
  ArrowRight,
  ChevronRight,
  LogOut,
  Compass,
  Map,
  CalendarDays,
  BookOpen,
  Mic,
  ChartNoAxesCombined,
  GraduationCap,
  UserRound,
  House,
  NotebookPen,
  PlayCircle,
  Bookmark,
} from "lucide-react";
import { catalog } from "./catalog";
import { day } from "./plan";
import type { RecordPlan } from "./plan";

const Replay = createContext<() => void>(() => {});
export const originals = Object.keys(catalog);
export type Course = {
  modules: string[][];
  resources?: number[];
  checks: string[][];
  interviews: string[][];
};
export type State = {
  learning?: import("./learning").Learning;
  store: { active: string; plans: Record<string, RecordPlan> };
  answers: number[];
  scores: Record<string, boolean[]>;
  courses: Record<string, Course>;
  discoveryV3: number[];
  bookmarks: string[];
};
type User = {
  id: string;
  email: string;
  profile: Record<string, string>;
  state?: State;
  revision: number;
};
const demo: User = {
  id: "demo",
  email: "",
  revision: 0,
  profile: {
    name: "Asha Rao",
    college: "Demo College",
    degree: "B.Tech",
    branch: "Computer Science",
    semester: "4",
    year: "2029",
    goal: "Internship",
    level: "Beginner",
  },
};
const keys = {
  learning: "learningV1",
  store: "skillmirror-v1",
  answers: "discovery2",
  scores: "trials2",
  courses: "coursesV1",
  discoveryV3: "discoveryV3",
  bookmarks: "bookmarksV1",
};
export function install(role: string, c: Course) {
  if (!originals.includes(role) && !(role in Object.prototype))
    catalog[role] = c.modules.map(([name, ...tasks], index) => [
      name,
      c.resources?.[index] != null ? "clip:" + c.resources[index] : "",
      ...tasks,
    ]);
}
function initial(user: User): State {
  const role = "Data Science";
  const data: State = {
    store: {
      active: role,
      plans: {
        [role]: {
          p: {
            role,
            start: day(),
            months: 3,
            hours: 1.5,
            days: [1, 2, 3, 4, 5, 6, 0],
          },
          log: {},
        },
      },
    },
    answers: [],
    scores: {},
    courses: {},
    discoveryV3: [],
    learning: {},
    bookmarks: [],
    ...user.state,
  };
  if (user.id === "demo") {
    // Retire the previous demo once per browser. Keep later demo sessions intact.
    try {
      const marker = "skillmirror.demo.reset.20261220";
      if (!localStorage.getItem(marker)) {
        for (const key of Object.values(keys)) localStorage.removeItem(key);
        localStorage.setItem(marker, "done");
      }
    } catch {}
    for (const [k, v] of Object.entries(keys))
      try {
        const value = localStorage.getItem(v);
        if (value) data[k] = JSON.parse(value);
      } catch {}
  }
  for (const r of Object.keys(catalog))
    if (!originals.includes(r)) delete catalog[r];
  for (const [r, c] of Object.entries(data.courses)) install(r, c);
  return data;
}
export async function api(
  path: string,
  data?: unknown,
  method = data ? "POST" : "GET",
) {
  const r = await fetch(
    (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/" + path,
    {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
    },
  );
  if (!r.ok) throw Error(String(r.status));
  return r.status === 204 ? null : r.json();
}
export const labels = [
  "My day",
  "Roadmap",
  "Lessons",
  "Discover careers",
  "Skill check",
  "Mock interview",
  "Home",
  "Explore careers",
  "My progress",
  "My profile",
  "Video lectures",
  "Practice zone",
  "Revision",
  "Job Fit",
  "Applications",
  "Resume review",
];
const pictures = [
  "calendar",
  "world_map",
  "books",
  "compass",
  "bullseye",
  "microphone",
  "house",
  "graduation_cap",
  "bar_chart",
  "memo",
  "open_book",
  "backpack",
  "open_book",
  "bullseye",
  "backpack",
  "memo",
];

function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  function apply(next: boolean) {
    document.documentElement.dataset.theme = next ? "dark" : "light";
    setDark(next);
  }
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      className="themeSwitch"
      title={label}
      aria-label={label}
      onClick={() => {
        apply(!dark);
        try {
          localStorage.setItem("skillmirror.theme", dark ? "light" : "dark");
        } catch {
          /* Keep the current theme for this page. */
        }
      }}
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

import { AshaPortrait } from "./AshaPortrait";
export function Bar({
  isDemo = false,
  view,
  go,
  end,
  name,
}: {
  isDemo?: boolean;
  view: number;
  go: (i: number) => void;
  end: () => void;
  name?: string;
}) {
  const [expanded, expand] = useState("");
  const replay = useContext(Replay);
  const ref = useRef<HTMLDialogElement>(null);
  function jump(i: number) {
    ref.current?.close();
    expand("");
    go(i);
  }
  return (
    <header>
      <div className="wrap top">
        <button aria-label="Open menu" onClick={() => ref.current.showModal()}>
          <Menu size={26} />
        </button>
        <button className="brand" onClick={() => jump(name ? 6 : 0)}>
          <Wordmark />
        </button>
        {(name || view !== 0) && (
          <span className="motto">Find your fit. Build your future.</span>
        )}
        <ThemeSwitch />
        {name ? (
          <button className="who" onClick={() => jump(9)}>
            {isDemo ? <AshaPortrait size={32} /> : <UserRound size={18} />}
            {name.split(" ")[0]}
          </button>
        ) : (
          <button className="who" onClick={() => jump(1)}>
            Log in
          </button>
        )}
      </div>
      <dialog
        className="drawer"
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <div className="line">
            <b className="brand">
              <Wordmark />
            </b>
            <button aria-label="Close menu" onClick={() => ref.current.close()}>
              <X />
            </button>
          </div>
          {name ? (
            <>
              <button
                aria-current={view === 6 ? "page" : undefined}
                onClick={() => jump(6)}
              >
                <Art id="house" size={26} />
                Home
              </button>
              {[
                { title: "Careers", links: [3, 7] },
                { title: "Learning", links: [0, 1, 2, 12, 8] },
                { title: "Practice", links: [4, 11, 5] },
                { title: "Applications", links: [13, 15] },
              ].map(({ title, links }) => (
                <div key={title} className="navGroup">
                  <button
                    aria-expanded={expanded === title}
                    aria-controls={"group-" + title}
                    data-current={links.includes(view === 14 ? 13 : view)}
                    onClick={() => expand(expanded === title ? "" : title)}
                  >
                    <Art
                      id={
                        title === "Careers"
                          ? "compass"
                          : title === "Learning"
                            ? "books"
                            : title === "Applications"
                              ? "backpack"
                              : "microphone"
                      }
                      size={26}
                    />
                    {title}
                    <ChevronRight size={16} />
                  </button>
                  <div hidden={expanded !== title} id={"group-" + title}>
                    {links.map((n) => (
                      <button
                        key={n}
                        aria-current={
                          (view === 14 ? 13 : view) === n ? "page" : undefined
                        }
                        onClick={() => jump(n)}
                      >
                        <Art id={pictures[n]} size={21} />
                        {labels[n]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                data-profile=""
                aria-current={view === 9 ? "page" : undefined}
                onClick={() => jump(9)}
              >
                <Art id="memo" size={26} />
                My profile
              </button>
              <hr />
              <button
                onClick={() => {
                  ref.current.close();
                  replay();
                }}
              >
                <CircleHelp size={19} />
                Replay tutorial
              </button>
              <button
                onClick={() => {
                  ref.current.close();
                  end();
                }}
              >
                <LogOut size={19} />
                Log out
              </button>
            </>
          ) : (
            ["Home", "Log in", "Create account", "Demo Account"].map((s, i) => (
              <button key={s} onClick={() => jump(i)}>
                {s}
              </button>
            ))
          )}
        </div>
      </dialog>
    </header>
  );
}
import { Tutorial, tourSteps } from "./Walk";
const fields = {
  name: "Full name",
  college: "College or university",
  degree: "Degree",
  branch: "Branch or specialization",
  semester: "Semester or study stage",
  year: "Graduation year",
  level: "Skill level",
  goal: "Career goal",
};
const resumeKey = "skillmirror.tab.v1";
export function rememberPage(id: string, view: number) {
  try {
    sessionStorage.setItem(resumeKey, JSON.stringify({ id, view }));
  } catch {}
}
function clearPage() {
  try {
    sessionStorage.removeItem(resumeKey);
  } catch {}
}
export function Portal({
  children,
}: {
  children: (
    user: User,
    state: State,
    update: (s: State) => void,
    end: () => void,
    start: number,
  ) => ReactNode;
}) {
  const [screen, show] = useState(0),
    [start, setStart] = useState(6),
    [tour, showTour] = useState(false),
    [user, set] = useState<User>(),
    [state, put] = useState<State>(),
    [busy, wait] = useState(true),
    [error, warn] = useState(""),
    [status, statusText] = useState("");
  const queue = useRef(Promise.resolve()),
    rev = useRef(0),
    broken = useRef(false);
  function enter(u: User, onboarding = false, view = 6) {
    setStart(view);
    rememberPage(u.id, view);
    showTour(onboarding);
    window.scrollTo(0, 0);
    rev.current = u.revision;
    broken.current = false;
    put(initial(u));
    set(u);
    statusText("");
    warn("");
  }
  useEffect(() => {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(resumeKey) || "null");
    } catch {}
    const view =
      Number.isInteger(saved?.view) &&
      saved.view >= 0 &&
      saved.view < labels.length
        ? saved.view
        : 6;
    if (saved?.id === "demo") {
      enter(demo, false, view);
      wait(false);
      return;
    }
    let cancelled = false;
    api("student")
      .then((u) => {
        if (cancelled) return;
        if (u) enter(u, false, u.id === saved?.id ? view : 6);
        else clearPage();
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) wait(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  function go(i: number) {
    warn("");
    if (busy) return;
    if (i === 3) enter(demo, true);
    else show(i === 0 || i === 1 ? i : 2);
    window.scrollTo(0, 0);
  }
  function update(next: State) {
    put(next);
    if (user.id === "demo") {
      try {
        for (const [k, v] of Object.entries(keys))
          localStorage.setItem(v, JSON.stringify(next[k]));
      } catch {
        statusText("Storage unavailable. Demo changes may be lost.");
      }
      return;
    }
    statusText("Saving…");
    queue.current = queue.current
      .then(async () => {
        if (broken.current) return;
        const result = await api(
          "student",
          { id: user.id, revision: rev.current, state: next },
          "PUT",
        );
        rev.current = result.revision;
        statusText("");
      })
      .catch((e) => {
        broken.current = e.message === "409";
        statusText(
          broken.current
            ? "Session changed. Reload to retrieve the latest saved work."
            : "Could not sync. Check your connection.",
        );
      });
  }
  async function end() {
    await queue.current;
    if (status && !confirm("Some changes may be unsaved. Log out anyway?"))
      return;
    if (user.id !== "demo")
      try {
        await api("logout", {});
      } catch {
        statusText("Log out failed. Please retry.");
        return;
      }
    clearPage();
    set(undefined);
    put(undefined);
    show(0);
    statusText("");
  }
  if (user)
    return (
      <>
        {status && (
          <div role="status" className="sync">
            {status}
            {!broken.current && status !== "Saving…" && (
              <button onClick={() => update(state)}>Retry</button>
            )}
          </div>
        )}
        <Replay.Provider value={() => showTour(true)}>
          <Reader.Provider value={{ id: user.id, level: user.profile.level }}>
            {children(user, state, update, end, start)}
          </Reader.Provider>
          {tour && (
            <Tutorial
              isDemo={user.id === "demo"}
              close={() => showTour(false)}
            />
          )}
        </Replay.Provider>
      </>
    );
  const register = screen === 2;
  return (
    <>
      <Bar view={screen} go={go} end={end} />
      <main className="wrap front">
        {screen === 0 ? (
          <Landing signup={() => go(2)} demo={() => go(3)} busy={busy} />
        ) : (
          <form
            className="auth"
            aria-label={register ? "Create account" : "Log in"}
            key={screen}
            onSubmit={async (e) => {
              e.preventDefault();
              const input = Object.fromEntries(new FormData(e.currentTarget));
              wait(true);
              warn("");
              try {
                const { email, password, ...profile } = input;
                enter(
                  await api(register ? "register" : "login", {
                    email,
                    password,
                    ...(register ? { profile } : {}),
                  }),
                  register,
                );
              } catch (e) {
                warn(
                  e.message === "409"
                    ? "This email is registered. Log in instead."
                    : e.message === "401"
                      ? "Check your email and password."
                      : e.message === "400"
                        ? "Complete all fields with valid information."
                        : "Account service unavailable. Try the demo or retry later.",
                );
              } finally {
                wait(false);
              }
            }}
          >
            <button type="button" onClick={() => go(0)}>
              ← Home
            </button>
            <h1>{register ? "Create your account" : "Welcome back"}</h1>
            <div className="fields">
              {register &&
                Object.entries(fields).map(([k, label]) => (
                  <label key={k}>
                    {label}
                    {k === "level" || k === "goal" ? (
                      <select name={k}>
                        {(k === "level"
                          ? ["Beginner", "Intermediate", "Advanced"]
                          : [
                              "Explore careers",
                              "Internship",
                              "Placement",
                              "Upskilling",
                            ]
                        ).map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        maxLength={120}
                        name={k}
                        placeholder={
                          k === "degree"
                            ? "e.g. B.Tech"
                            : k === "branch"
                              ? "e.g. Electronics"
                              : ""
                        }
                      />
                    )}
                  </label>
                ))}
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete={register ? "new-password" : "current-password"}
                  minLength={10}
                  maxLength={128}
                  required
                  placeholder="At least 10 characters"
                />
              </label>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {register ? "Create account" : "Log in"}
            </button>
            <div className="line">
              <button type="button" onClick={() => go(register ? 1 : 2)}>
                {register ? "Log in" : "Create account"}
              </button>
              <button type="button" disabled={busy} onClick={() => go(3)}>
                Demo Account
              </button>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
