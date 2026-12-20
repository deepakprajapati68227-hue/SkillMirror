import { useState } from "react";
import { plus, day, type Session } from "./plan";
import { learn, type Attempt } from "./learning";
import type { State } from "./portal";
type Props = {
  state: State;
  plan: Session[];
  update: (s: State) => void;
  now: string;
};
type Question = {
  question: string;
  choices: string[];
  answer: number;
  why: string;
};
const cues = [
  "Explain the main idea in one sentence.",
  "What information do you need at the start?",
  "Describe a concrete example.",
  "Write the first two steps from memory.",
  "What would a correct result look like?",
  "Name a likely mistake and how to spot it.",
  "Change one assumption. What happens?",
  "How would you test an unusual input?",
  "Compare two possible approaches.",
  "How would you teach this to a beginner?",
];
function practice(s: Session): Question[] {
  return cues.map((cue, i) => {
    const t = s.tasks[i % s.tasks.length];
    return {
      question: t.title + " — " + cue,
      choices: [],
      answer: 0,
      why: "Check your explanation against " + t.topic + ". " + t.note,
    };
  });
}
export function reviewDue(history: Attempt[], first: string) {
  const dates = [...new Set(history.map((a) => a.date))].sort();
  if (!dates.length) return first;
  let last = dates[0];
  for (const offset of [3, 7, 14]) {
    const due = plus(dates[0], offset);
    const done = dates.find((d) => d >= due && d > last);
    if (!done) return due;
    last = done;
  }
  return "";
}
export function Revision({
  state,
  plan,
  update,
  now,
  lesson,
}: { lesson?: string } & Props) {
  const role = state.store.active,
    log = state.store.plans[role].log;
  const history = state.learning?.attempts || [];
  const sessions = plan
    .filter((s) => s.tasks.every((t) => log[t.id]))
    .map((s) => {
      const past = history.filter((a) => a.role === role && a.lesson === s.d);
      return { s, past, due: reviewDue(past, s.d) };
    })
    .sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
  const [chosen, pick] = useState(lesson || "");
  const selected = sessions.find((x) => x.s.d === chosen);
  return (
    <article className="revision">
      <h2>Revision</h2>
      <p>
        Each completed day unlocks a 10-question quiz. Review again after 3, 7
        and 14 days. Keep studying at your own pace.
      </p>
      {selected ? (
        <>
          <button onClick={() => pick("")}>All completed days</button>
          <Quiz
            key={chosen}
            state={state}
            update={update}
            lesson={selected.s}
            past={selected.past}
          />
        </>
      ) : sessions.length ? (
        sessions.map(({ s, past, due }) => (
          <button
            className="choice reviewDay"
            key={s.d}
            onClick={() => pick(s.d)}
          >
            <span>
              <b>{s.tasks[0].topic}</b>
              <br />
              <small>
                {past.length
                  ? "Last score " +
                    past.at(-1)!.correct +
                    "/10" +
                    (past.at(-1)!.self ? " (self-rated)" : "")
                  : "First quiz"}{" "}
                ·{" "}
                {!due
                  ? "Review cycle complete"
                  : due <= now
                    ? "Ready now"
                    : "Next review " + due}
              </small>
            </span>
            <time dateTime={s.d}>{s.d}</time>
          </button>
        ))
      ) : (
        <p>Finish a day’s tasks to unlock your first quiz.</p>
      )}
    </article>
  );
}
function Quiz({
  lesson,
  state,
  update,
  past,
}: {
  lesson: Session;
  state: State;
  update: Props["update"];
  past: Attempt[];
}) {
  const [items, show] = useState<Question[]>([]),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [answers, set] = useState<number[]>([]),
    [choice, select] = useState(-1),
    [draft, write] = useState(""),
    [revealed, reveal] = useState(false);
  const role = state.store.active,
    i = answers.length,
    q = items[i],
    self = items.length > 0 && !items[0].choices.length;
  const [typed, remember] = useState<Record<number, string>>({});
  const short =
    q &&
    !self &&
    [2, 7].includes(i) &&
    q.choices.every((c) => !c.includes(" ") && c.length <= 26);
  async function start() {
    wait(true);
    remember({});
    warn("");
    try {
      const data = await learn("quiz", {
        role,
        lessons: lesson.tasks.map((t) => [t.topic, t.title, t.kind]),
        review: past.at(-1)?.missed,
      });
      show(data.items);
    } catch {
      warn(
        "Quiz generation is unavailable. Retry or try 10 self-rated recall questions.",
      );
    } finally {
      wait(false);
    }
  }
  function next(n: number) {
    const all = [...answers, n];
    set(all);
    select(-1);
    write("");
    reveal(false);
    if (all.length === 10) {
      const missed = items
        .filter((x, k) => x.answer !== all[k])
        .map((x) => x.question);
      const attempt = {
        role,
        date: day(),
        lesson: lesson.d,
        correct: 10 - missed.length,
        missed,
        self,
      };
      update({
        ...state,
        learning: {
          ...state.learning,
          attempts: [...(state.learning?.attempts || []), attempt].slice(-500),
        },
      });
    }
  }
  return (
    <section className="learnNote">
      <h3>
        {lesson.d} · {lesson.tasks[0].topic}
      </h3>
      {!items.length ? (
        <>
          <p>{[...new Set(lesson.tasks.map((t) => t.title))].join(" · ")}</p>
          {past.length > 0 && (
            <details>
              <summary>Previous attempts ({past.length})</summary>
              {past
                .slice()
                .reverse()
                .map((a, k) => (
                  <p key={k}>
                    {a.date} · {a.correct}/10 {a.self ? "self-rated" : ""}
                    <br />
                    {a.missed.join(" ")}
                  </p>
                ))}
            </details>
          )}
          <p>
            Generate 10 questions using your lesson topics and previously missed
            questions.
          </p>
          <button className="primary" disabled={busy} onClick={start}>
            {busy ? "Preparing 10 questions…" : "Start 10-question quiz"}
          </button>
          <button disabled={busy} onClick={() => show(practice(lesson))}>
            Offline recall · self-rated
          </button>
          <p role="status">{error}</p>
        </>
      ) : q ? (
        <>
          <small>Question {i + 1} of 10</small>
          <div className="quizTrail" aria-hidden>
            {Array.from({ length: 10 }, (_, n) => (
              <i
                key={n}
                data-step={n < i ? "past" : n === i ? "now" : "later"}
              />
            ))}
          </div>
          <h3>{q.question}</h3>
          {self ? (
            <>
              <textarea
                placeholder="Answer from memory"
                aria-label="Recall answer"
                value={draft}
                onChange={(e) => write(e.target.value)}
              />
              {revealed ? (
                <>
                  <p>{q.why}</p>
                  <button onClick={() => next(0)}>I explained it</button>
                  <button onClick={() => next(1)}>Needs work</button>
                </>
              ) : (
                <button disabled={!draft.trim()} onClick={() => reveal(true)}>
                  Check my recall
                </button>
              )}
            </>
          ) : (
            <>
              {short && !revealed ? (
                <>
                  <label>
                    Short answer
                    <input
                      aria-label="Short answer"
                      value={draft}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                  <button onClick={() => reveal(true)}>
                    Show choices instead
                  </button>
                  <button
                    className="primary"
                    disabled={!draft.trim()}
                    onClick={() => {
                      remember({ ...typed, [i]: draft.trim() });
                      next(
                        q.choices.findIndex(
                          (c) =>
                            c.trim().toLowerCase() ===
                            draft.trim().toLowerCase(),
                        ),
                      );
                    }}
                  >
                    Next question
                  </button>
                </>
              ) : (
                <>
                  {q.choices.map((v, j) => (
                    <button
                      key={j}
                      className="choice"
                      aria-pressed={choice === j}
                      onClick={() => select(j)}
                    >
                      <span className="letter" aria-hidden>
                        {String.fromCharCode(65 + j)}
                      </span>
                      {v}
                    </button>
                  ))}
                  <button
                    className="primary"
                    disabled={choice < 0}
                    onClick={() => next(choice)}
                  >
                    {i === 9 ? "See results" : "Next question"}
                  </button>
                </>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <h2>
            {past.at(-1)?.correct}/10 {self ? "· self-rated" : ""}
          </h2>
          <p>
            {
              [
                "Revisit the lesson and try again.",
                "Try extra practice.",
                "Review the missed concepts.",
                "You’re ready to continue.",
              ][[5, 7, 9].filter((n) => past.at(-1)!.correct >= n).length]
            }
          </p>
          {items.map((x, j) => (
            <details key={j} open={answers[j] !== x.answer}>
              <summary>
                {answers[j] === x.answer ? "✓" : "Review"} · {x.question}
              </summary>
              {!self && (
                <p>
                  Your choice · {typed[j] || x.choices[answers[j]]}
                  <br />
                  Correct · {x.choices[x.answer]}
                </p>
              )}
              <p>{x.why}</p>
            </details>
          ))}
          <button
            onClick={() => {
              set([]);
              show([]);
            }}
          >
            Try a new set
          </button>
        </>
      )}
    </section>
  );
}
export function Weekly({
  state,
  now,
  tab,
}: {
  state: State;
  now: string;
  tab: (n: number) => void;
}) {
  const role = state.store.active,
    log = state.store.plans[role].log;
  const since = plus(now, -6),
    week = (state.learning?.attempts || []).filter(
      (a) => a.role === role && a.date >= since,
    );
  const assessed = week.filter((a) => !a.self),
    mean = assessed.length
      ? Math.round(
          (10 * assessed.reduce((n, a) => n + a.correct, 0)) / assessed.length,
        )
      : null;
  const data = state.learning?.attempts || [];
  const due = [
    ...new Set(data.filter((a) => a.role === role).map((a) => a.lesson)),
  ].filter((lesson) => {
    const d = reviewDue(
      data.filter((a) => a.role === role && a.lesson === lesson),
      lesson,
    );
    return d && d <= now;
  }).length;
  const missed = week
    .slice()
    .reverse()
    .find((a) => a.missed.length)?.missed[0];
  return (
    <section className="homePanel learnNote">
      <h2>Your last 7 days</h2>
      {due > 0 && (
        <b>
          {due} spaced {due === 1 ? "review" : "reviews"} due
        </b>
      )}
      <p>
        {Object.values(log).filter((d) => d >= since).length} tasks completed ·{" "}
        {week.length} quizzes{" "}
        {mean !== null ? " · " + mean + "% scored quiz average" : ""}
      </p>
      <p>
        {missed
          ? "Practise again · " + missed
          : week.length
            ? "Keep using your skills in a small project."
            : "After your next lesson, try a short revision quiz."}
      </p>
      <button onClick={() => tab(12)}>Review lessons</button>
      <button onClick={() => tab(13)}>Check a job opening</button>
    </section>
  );
}
