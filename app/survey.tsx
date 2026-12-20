import { useState, useEffect, useRef } from "react";
import { Recorder } from "./Recorder";
import { learn } from "./learning";
import { usePrompt } from "./miraVoice";
import { validOptions } from "./discoveryOptions.cjs";

import dynamic from "next/dynamic";
import { ArrowRight, Volume2, Settings2 } from "lucide-react";

const Guide = dynamic(() => import("./Guide"), { ssr: false });
const paths: Record<string, number[]> = {
  "Motion Graphics Designer": [2, 1, 4],
  "Video Editor": [2, 4, 3],
  "Data Science": [0, 1, 5],
  "Data Analysis": [0, 4, 3],
  "Frontend Engineering": [2, 1, 3],
  "Backend Engineering": [1, 0, 5],
  "Robotics Engineer": [5, 1, 0],
  "UX Designer": [2, 3, 0],
  "Product Manager": [4, 3, 1],
  "Digital Marketing Specialist": [4, 2, 0],
  "Financial Analyst": [0, 4, 1],
  "Learning Designer": [3, 2, 4],
  "Mechanical Design Engineer": [5, 2, 1],
  "Biomedical Engineer": [5, 3, 0],
  "Cloud Engineer": [1, 5, 4],
  "Business Analyst": [4, 0, 3],
  "Electronics Engineer": [5, 0, 1],
  "Research Scientist": [0, 5, 3],
  "Community Manager": [3, 4, 2],
  "Game Developer": [2, 1, 5],
};
function related(p: Record<string, string>) {
  const subject = p.degree + " " + p.branch;
  if (/electronics|electrical|\bece\b/i.test(subject))
    return ["Electronics Engineer", "Robotics Engineer"];
  if (/mechanical|mechatronic/i.test(subject))
    return ["Mechanical Design Engineer", "Robotics Engineer"];
  if (/commerce|b\.?com|finance|business|bba/i.test(subject))
    return ["Financial Analyst", "Business Analyst"];
  if (/biology|biotech|medical/i.test(subject))
    return ["Biomedical Engineer", "Research Scientist"];
  if (/design|arts|psychology/i.test(subject))
    return ["UX Designer", "Learning Designer"];
  if (/computer|software|cse|informatics/i.test(subject))
    return ["Frontend Engineering", "Backend Engineering", "Data Science"];
  return [];
}
export function suggestions(p: Record<string, string>) {
  return [...new Set([...related(p), ...Object.keys(paths)])];
}
const names = [
  "patterns and evidence",
  "building systems",
  "visual design",
  "helping people",
  "planning and strategy",
  "physical devices",
];
const questions = [
  [
    "What would you most enjoy doing on a free afternoon?",
    "Solve a puzzle",
    "Build a small app",
    "Sketch a poster",
    "Teach a friend",
    "Plan an event",
    "Fix a gadget",
  ],
  [
    "What makes a class satisfying?",
    "Finding a pattern",
    "Getting code to work",
    "Making a model look right",
    "A lively discussion",
    "Making a decision",
    "A hands-on lab",
  ],
  [
    "Which campus club would you try?",
    "Research",
    "Coding",
    "Design",
    "Mentoring",
    "Entrepreneurship",
    "Robotics",
  ],
  [
    "What would you like to show at a college exhibition?",
    "A discovery",
    "A working tool",
    "An interactive story",
    "A workshop",
    "A business idea",
    "A prototype",
  ],
  [
    "Which part of a team project comes naturally?",
    "Checking facts",
    "Automating steps",
    "Drawing the flow",
    "Listening to users",
    "Setting priorities",
    "Testing equipment",
  ],
  [
    "A campus bus keeps arriving late. Where do you start?",
    "Compare travel times",
    "Build a tracker",
    "Redraw the route map",
    "Ask passengers",
    "Review the timetable",
    "Inspect the vehicle",
  ],
  [
    "What kind of mistake do you spot first?",
    "A misleading average",
    "A broken rule",
    "Confusing navigation",
    "An overlooked user",
    "An unrealistic deadline",
    "A loose connection",
  ],
  [
    "Which workspace sounds inviting?",
    "A research lab",
    "A developer studio",
    "A design room",
    "A community centre",
    "A startup office",
    "A workshop",
  ],
  [
    "A friend opens a café. What would you offer to do?",
    "Study sales",
    "Set up ordering",
    "Design the menu",
    "Train staff",
    "Estimate costs",
    "Choose equipment",
  ],
  [
    "What would you most like to learn from scratch?",
    "Statistics",
    "Programming",
    "Illustration",
    "Facilitation",
    "Marketing",
    "CAD and electronics",
  ],
  [
    "Your team has one day to improve a website. Pick a goal.",
    "Measure drop-offs",
    "Speed it up",
    "Improve the layout",
    "Interview visitors",
    "Increase signups",
    "Test on older phones",
  ],
  [
    "What result feels most rewarding?",
    "A reliable finding",
    "A stable service",
    "An intuitive experience",
    "Someone learns a skill",
    "A successful launch",
    "A machine works",
  ],
  [
    "What would you rather read about?",
    "A new experiment",
    "How search works",
    "Accessible design",
    "Learning habits",
    "Why products succeed",
    "How sensors work",
  ],
  [
    "Which internship project would you choose?",
    "Forecast demand",
    "Build an API",
    "Prototype a mobile screen",
    "Support new students",
    "Plan a launch",
    "Assemble a device",
  ],
  [
    "A college festival has a long queue. What would you investigate?",
    "Peak arrival times",
    "Ticket scanning software",
    "Signs and directions",
    "Visitor needs",
    "Staff allocation",
    "Scanner reliability",
  ],
  [
    "What kind of feedback would you value most?",
    "Is my evidence strong?",
    "Is my solution robust?",
    "Is it easy to use?",
    "Did people feel heard?",
    "Did we meet our goal?",
    "Does it work outside the lab?",
  ],
];
const scale = ["Not yet", "A little", "Fairly confident", "Very confident"];
function tally(a: number[]) {
  const counts = names.map(() => 0);
  a.slice(0, 16).forEach((v) => {
    if (v >= 0) counts[v]++;
  });
  return counts;
}
export function Discover({ profile, state, update, choose }) {
  const a: number[] = state.discoveryV3,
    i = a.length,
    counts = tally(a),
    lead = counts.indexOf(Math.max(...counts));
  const [other, write] = useState(""),
    [mic, lock] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [settings, configure] = useState(false);
  const info = state.learning || {};
  const ai = info.personalised !== false;
  const { degree, branch, semester, goal, level } = profile;
  const student = { degree, branch, semester, goal, level };
  const responses = info.responses || [];
  const adaptive = info.adaptive || {};

  const prompts = [
    ...questions,
    ["How confident are you working with " + names[lead] + "?", ...scale],
    ["How comfortable are you with spreadsheets or code?", ...scale],
    [
      "A workshop has 10 seats and 7 bookings. How many seats remain?",
      "2",
      "3",
      "7",
      "17",
    ],
    [
      "How would you like to start preparing?",
      "Guided lessons",
      "A small project",
      "Interview practice",
      "Explore before deciding",
    ],
  ];
  const followUp =
    ai && i < 16 && validOptions(adaptive[i]) ? adaptive[i] : null;
  const q = followUp
    ? [followUp.question, ...followUp.choices]
    : prompts[i]?.slice();
  if (q && i === 0 && branch)
    q[0] =
      "As a " +
      branch +
      " student, what would you most enjoy doing on a free afternoon?";
  if (q && i > 0 && i < 16 && !followUp && counts[lead]) {
    const context = names[lead];
    if (
      i === 1 &&
      responses[0] &&
      /edit|video|animat|motion graphic/i.test(responses[0].answer)
    ) {
      q.splice(
        0,
        q.length,
        "When you make a video, what draws you in?",
        "Finding where viewers lose interest",
        "Building effects with code",
        "Designing motion and colour",
        "Telling a story people relate to",
        "Planning the production",
        "Setting up cameras and lights",
      );
    } else if (i === 1 || i === 9) {
      const situations = [
        "a first-year workshop",
        "a team under time pressure",
        "a project for your community",
        "your first placement",
      ];
      q[0] =
        "Imagine " +
        situations[Math.floor(i / 4)] +
        " involving " +
        context +
        ". Which part would you choose?";
      q.splice(
        1,
        6,
        "Study the results",
        "Build a working tool",
        "Design the visuals",
        "Help people use it",
        "Set goals and priorities",
        "Test physical equipment",
      );
    } else if (i === 3 || i === 7 || i === 11 || i === 15)
      q[0] =
        "Thinking about " +
        (branch || degree) +
        " and " +
        context +
        ", " +
        q[0].charAt(0).toLowerCase() +
        q[0].slice(1);
  }
  const mira = usePrompt(
    q && !mic && !busy && !other ? q.join(". ") : "",
    "discovery",
  );
  const talk = !!mira.playing;
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  const aliveRef = useRef(true);
  function back(n: number) {
    mira.stop();
    write("");
    warn("");
    update({
      ...state,
      discoveryV3: a.slice(0, n),
      learning: {
        ...info,
        matches: [],
        responses: responses.slice(0, n),
        adaptive: Object.fromEntries(
          Object.entries(adaptive).filter(([k]) => Number(k) <= n && n > 0),
        ),
      },
    });
  }
  async function answer(n: number, text: string) {
    if (mic || busy) return;
    mira.stop();
    warn("");
    const next = [...a, n];
    const log = [
      ...a.map(
        (v, j) =>
          responses[j] || {
            question: prompts[j][0],
            answer: v < 0 ? "Skipped" : prompts[j][v + 1],
          },
      ),
      { question: q[0], answer: text },
    ];
    const updated: NonNullable<typeof state.learning> = {
      ...info,
      responses: log,
      matches: [],
    };
    if (ai && text !== "Skipped" && i < 15 && (other.trim() || i % 3 === 0)) {
      wait(true);
      try {
        const follow = await learn("adapt", {
          student,
          answers: log.slice(-5),
          stage:
            i < 3
              ? "interests"
              : i < 7
                ? "working style"
                : i < 11
                  ? "real-life scenarios"
                  : "career goals",
          previousQuestions: log.map((x) => x.question),
        });
        const normal = (s: string) =>
          s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
        if (
          !log.some((x) => normal(x.question) === normal(follow.question)) &&
          new Set(follow.choices.map(normal)).size === 6
        )
          updated.adaptive = { ...adaptive, [i + 1]: follow };
      } catch {
        warn("Using a local question while AI is unavailable.");
      } finally {
        wait(false);
      }
    }
    if (!aliveRef.current) return;
    write("");
    if (next.length === 20 && ai && log.some((r) => r.answer !== "Skipped")) {
      wait(true);
      try {
        updated.matches = (
          await learn("matches", {
            student,
            answers: log,
            skills: state.scores,
          })
        ).matches;
      } catch {
        warn(
          "Personalised review unavailable. Showing matches based on your answers.",
        );
      } finally {
        wait(false);
      }
      if (!aliveRef.current) return;
    }
    update({ ...state, discoveryV3: next, learning: updated });
  }
  function custom() {
    const value = other.trim();
    const tags = [
      /analys|data|research|math|finance|pattern|number|puzzle/i,
      /cod|app|software|program|system|comput/i,
      /design|art|animat|video|edit|draw|visual|creativ/i,
      /teach|help|people|communicat|care/i,
      /manage|plan|business|market|lead/i,
      /hardware|robot|device|machine|circuit/i,
    ];
    answer(
      i === 18
        ? /^(3|three)$/i.test(value)
          ? 1
          : -1
        : i >= 16
          ? -1
          : tags.findIndex((t) => t.test(value)),
      value,
    );
  }
  const fit = related(profile);
  const ranked = suggestions(profile)
    .map((role) => {
      const [x, y, z] = paths[role];
      return {
        role,
        score:
          3 * counts[x] +
          2 * counts[y] +
          counts[z] +
          (responses.some((r) =>
            /animation|video|motion graphics/i.test(r.answer),
          ) && /Motion Graphics|Video Editor/.test(role)
            ? 5
            : 0),
        why: [x, y, z].filter((n) => counts[n]).map((n) => names[n]),
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(fit.includes(b.role)) - Number(fit.includes(a.role)),
    );
  const keyFor = (role: string) =>
    role
      .toLowerCase()
      .replace(/engineering|engineers?/g, "engineer")
      .replace(/[^a-z0-9+#]/g, "");
  const seen = new Set<string>();
  const matches = [
    ...(info.matches || []).map((m) => ({
      ...m,
      role:
        ranked.find((r) => keyFor(r.role) === keyFor(m.role))?.role ?? m.role,
    })),
    ...ranked.map(({ role, why }) => ({
      role,
      why: why.join(", ") || "Worth exploring",
      gap: "",
      next: "",
    })),
  ]
    .filter((m) => {
      const k = keyFor(m.role);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 6);
  const answered = counts.reduce((n, v) => n + v, 0);
  return (
    <div className="studio">
      <section className="mentor">
        <Guide talk={talk} />
        <h3>Mira</h3>
        <label className="autoRead">
          <input
            type="checkbox"
            checked={mira.auto}
            onChange={(e) => mira.toggle(e.target.checked)}
          />
          Read aloud automatically
        </label>
        {mira.notice && <small role="status">{mira.notice}</small>}
        {q && (
          <button
            disabled={mic || busy}
            onClick={() => mira.play(q.join(". "))}
          >
            <Volume2 size={16} />
            {talk ? "Stop" : "Read aloud"}
          </button>
        )}
      </section>
      <section className="conversation">
        <small>
          {profile.degree} · {profile.branch}
        </small>
        {error && <p role="status">{error}</p>}
        {busy && <p role="status">Personalising…</p>}
        {q ? (
          <>
            <div className="line">
              <b>
                {i < 4
                  ? "Interests"
                  : i < 8
                    ? "Working style"
                    : i < 12
                      ? "Scenarios"
                      : i < 16
                        ? "Career goals"
                        : "Starting point"}
              </b>
              <div className="discoveryControls">
                <small>{i + 1} / 20</small>
                <button
                  type="button"
                  aria-label="Discovery settings"
                  title="Discovery settings"
                  aria-expanded={settings}
                  aria-controls="discovery-settings"
                  onClick={() => configure(!settings)}
                >
                  <Settings2 size={18} />
                </button>
              </div>
            </div>
            <div id="discovery-settings" hidden={!settings}>
              <label className="autoRead">
                <input
                  type="checkbox"
                  checked={ai}
                  disabled={busy || mic}
                  onChange={(e) =>
                    update({
                      ...state,
                      learning: { ...info, personalised: e.target.checked },
                    })
                  }
                />
                Personalised follow-ups
              </label>
              <small>
                Turn this off to use local questions for the rest of discovery.
                You can change it anytime.
              </small>
            </div>
            {ai && i === 0 && (
              <small>
                Personalisation uses your study details, answers and skill
                results for follow-ups and final matches. Leave out personal
                details.
              </small>
            )}
            <progress max={20} value={i + 1} />
            <h2 aria-live="polite">
              <span className="promptIn" key={i}>
                {q[0]}
              </span>
            </h2>
            <div className="answerGrid">
              {q.slice(1).map((_, j) => {
                const n = i < 16 && !followUp ? (j + i * 5) % 6 : j;
                return (
                  <button
                    className="choice"
                    key={q[0] + n}
                    disabled={mic || busy}
                    onClick={() =>
                      answer(followUp?.interests?.[n] ?? n, q[n + 1])
                    }
                  >
                    <span className="letter" aria-hidden>
                      {String.fromCharCode(65 + j)}
                    </span>
                    {q[n + 1]}
                  </button>
                );
              })}
            </div>
            <div className="customAnswer">
              <label>
                Other answer
                <textarea
                  disabled={busy}
                  value={other}
                  maxLength={650}
                  placeholder="Write your own answer or record it below"
                  onChange={(e) => {
                    mira.stop();
                    write(e.target.value);
                  }}
                />
              </label>
              <Recorder
                key={i}
                remaining={650 - other.length - (other ? 1 : 0)}
                busy={busy}
                lock={lock}
                append={(v) => write((s) => (s + " " + v).trim().slice(0, 650))}
              />
              <button
                className="primary"
                disabled={mic || busy || !other.trim()}
                onClick={custom}
              >
                Use my answer
              </button>
            </div>
            <div className="line">
              <button disabled={!i || mic || busy} onClick={() => back(i - 1)}>
                Back
              </button>
              <button
                disabled={mic || busy}
                onClick={() => answer(-1, "Skipped")}
              >
                Skip question
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>
              {answered ? "Your career matches" : "Explore possible careers"}
            </h2>
            <p>
              {info.matches?.length
                ? "Based on your interests, education and answers."
                : answered
                  ? "Your strongest interest is " + names[lead] + "."
                  : "Select a career to explore its roadmap."}{" "}
              These suggestions describe interests, not job readiness.
            </p>
            {a[18] !== -1 && (
              <p>
                Practice check · {a[18] === 1 ? "Correct" : "Review"} — 10 seats
                minus 7 bookings leaves 3.
              </p>
            )}

            <details>
              <summary>Review answers</summary>
              {responses.map((r, k) => (
                <p key={k}>
                  <b>{r.question}</b>
                  <br />
                  {r.answer}
                </p>
              ))}
            </details>
            <div className="matchList">
              {matches.map(({ role, why, gap, next }, j) => (
                <button
                  className="choice"
                  key={role}
                  data-rank={j + 1}
                  onClick={() => choose(role)}
                >
                  <span>
                    <b>{j + 1 + ". " + role}</b>
                    <small>{why}</small>
                    {gap && <small>Skill to explore: {gap}</small>}
                    {next && <small>First step: {next}</small>}
                    {fit.includes(role) && (
                      <small>Related to your studies</small>
                    )}
                    {state.scores[role]?.length ? (
                      <small>
                        {state.scores[role].at(-1)
                          ? "Latest check correct"
                          : "Practice needed"}
                      </small>
                    ) : null}
                  </span>
                  <ArrowRight size={17} />
                </button>
              ))}
            </div>
            <div className="line">
              <button disabled={busy} onClick={() => back(i - 1)}>
                Back
              </button>
              <button disabled={busy} onClick={() => back(0)}>
                Retake discovery
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
