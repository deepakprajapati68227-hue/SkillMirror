import { useState } from "react";
import { learn } from "./learning";
import { Media } from "./Media";
import {
  BookOpenCheck,
  PencilLine,
  Wrench,
  BriefcaseBusiness,
  MessageSquareText,
  Trophy,
} from "lucide-react";

type Question = {
  question: string;
  choices: string[];
  answer: number;
  why: string;
};
type Exercise = { question: string; checks: string[]; example: string };
type Review = { strength: string; improve: string; next: string };
const modes = [
  ["Quick quiz", "10 questions", BookOpenCheck],
  ["Challenge", "10 harder questions", Trophy],
  ["Scenario", "Make a decision", BriefcaseBusiness],
  ["Hands-on", "Build a solution", PencilLine],
  ["Troubleshoot", "Find and fix a mistake", Wrench],
  ["Written answer", "Explain your thinking", MessageSquareText],
] as const;
export function Practice({
  role,
  modules,
  initial,
  level,
  tab,
}: {
  role: string;
  modules: string[][];
  initial: number;
  level: string;
  tab: (n: number) => void;
}) {
  const [module, pick] = useState(initial),
    [focus, choose] = useState(""),
    [difficulty, setLevel] = useState(level || "Beginner");
  const [name, , ...goals] = modules[module];
  return (
    <section className="hub practiceZone">
      <h1>Practice zone</h1>
      <div className="practiceSettings">
        <label>
          Module
          <select
            value={module}
            onChange={(e) => {
              pick(+e.target.value);
              choose("");
            }}
          >
            {modules.map(([m], i) => (
              <option key={i} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          Topic
          <select value={focus} onChange={(e) => choose(e.target.value)}>
            <option value="">Whole module</option>
            {goals.map((g, i) => (
              <option key={i}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select value={difficulty} onChange={(e) => setLevel(e.target.value)}>
            {["Beginner", "Intermediate", "Advanced"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <Round
        key={JSON.stringify([role, module, focus, difficulty])}
        role={role}
        topic={name}
        goals={focus ? [focus] : goals}
        moduleIndex={module}
        difficulty={difficulty}
      />
      <div className="actions">
        <button onClick={() => tab(4)}>Take a skill check</button>
        <button onClick={() => tab(5)}>Mock interview</button>
      </div>
    </section>
  );
}
function Round({
  moduleIndex,
  role,
  topic,
  goals,
  difficulty,
}: {
  moduleIndex: number;
  role: string;
  topic: string;
  goals: string[];
  difficulty: string;
}) {
  const [questions, load] = useState<Question[]>([]),
    [answers, answer] = useState<number[]>([]),
    [selection, select] = useState(-1);
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [mode, pick] = useState("");
  const [task, setTask] = useState<Exercise>(),
    [draft, write] = useState(""),
    [response, review] = useState<Review>();
  const [revealed, reveal] = useState(false);
  const context = { role, topic, difficulty, goals };
  const key = "practice.v1." + JSON.stringify(context);
  function restore(): Question[] {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || "[]");
      return Array.isArray(saved)
        ? saved
            .filter(
              (q) =>
                typeof q?.question === "string" &&
                Array.isArray(q.choices) &&
                q.choices.length === 4 &&
                typeof q.why === "string" &&
                q.choices.every((c: unknown) => typeof c === "string") &&
                Number.isInteger(q.answer) &&
                q.answer >= 0 &&
                q.answer < 4,
            )
            .slice(0, 10)
        : [];
    } catch {
      return [];
    }
  }
  const [weak, remember] = useState(restore);
  function reset() {
    pick("");
    warn("");
    load([]);
    answer([]);
    select(-1);
    setTask(undefined);
    review(undefined);
    write("");
    reveal(false);
  }
  async function start(kind: string) {
    reset();
    pick(kind);
    wait(true);
    try {
      if (kind === "Quick quiz" || kind === "Challenge") {
        const data = await learn("quiz", {
          role,
          lessons: goals.map((g) => [topic, g, "Apply"]),
          difficulty: kind === "Challenge" ? "Advanced" : difficulty,
          mode: kind,
          previousQuestions: questions.map((q) => q.question),
        });
        load(data.items);
      } else
        setTask(
          await learn("exercise", {
            ...context,
            mode: kind,
            previous: task?.question,
          }),
        );
    } catch {
      warn(
        "Couldn’t prepare this practice set. Retry or choose another activity.",
      );
    } finally {
      wait(false);
    }
  }
  async function evaluate() {
    wait(true);
    warn("");
    try {
      review(await learn("critique", { ...context, task, answer: draft }));
    } catch {
      warn(
        "Feedback is unavailable. You can still compare your work with the example.",
      );
    } finally {
      wait(false);
      reveal(true);
    }
  }
  const index = answers.length,
    q = questions[index];
  const missed = questions.filter((item, i) => item.answer !== answers[i]);
  function advance() {
    if (index + 1 === questions.length) {
      const wrong = questions.filter(
        (item, i) => item.answer !== (i === index ? selection : answers[i]),
      );
      remember(wrong);
      try {
        sessionStorage.setItem(key, JSON.stringify(wrong));
      } catch {}
    }
    answer([...answers, selection]);
    select(-1);
  }
  return (
    <section className="practiceRound" aria-busy={busy}>
      {!mode ? (
        <>
          <h2>Practise {goals.length === 1 ? goals[0] : topic}</h2>
          <div className="modeGrid">
            {modes.map(([title, desc, Icon]) => (
              <button
                className="choice"
                key={title}
                onClick={() => start(title)}
              >
                <Icon />
                <span>
                  {title}
                  <small>{desc}</small>
                </span>
              </button>
            ))}
          </div>
          {weak.length > 0 && (
            <button
              onClick={() => {
                load(weak);
                pick("Weak areas");
              }}
            >
              Retry {weak.length} missed questions
            </button>
          )}
          <small>
            New exercises use the selected topic and level. Scores are separate
            from daily revision.
          </small>
        </>
      ) : (
        <>
          <div className="line">
            <b>{mode}</b>
            <button onClick={reset} disabled={busy}>
              Change activity
            </button>
          </div>
          {busy && (
            <p role="status">
              {task ? "Checking your answer…" : "Preparing your questions…"}
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          {!busy && !task && !questions.length && (
            <button onClick={() => start(mode)}>Retry</button>
          )}
          {q ? (
            <div key={index}>
              <p>
                Question {index + 1} of {questions.length}
              </p>
              <progress max={questions.length} value={index + 1} />
              <h2 aria-live="polite">{q.question}</h2>
              {q.choices.map((c, j) => (
                <button
                  className="choice"
                  key={j}
                  disabled={selection >= 0}
                  data-correct={selection >= 0 && q.answer === j}
                  aria-pressed={selection === j}
                  onClick={() => select(j)}
                >
                  {c}
                </button>
              ))}
              {selection >= 0 && (
                <>
                  <p role="status">
                    <b>
                      {q.answer === selection
                        ? "Correct. "
                        : "Review this one. "}
                    </b>
                    {q.why}
                  </p>
                  <button className="primary" onClick={advance}>
                    {index + 1 === questions.length
                      ? "See results"
                      : "Next question"}
                  </button>
                </>
              )}
            </div>
          ) : questions.length > 0 ? (
            <div>
              <h2>
                {questions.length - missed.length}/{questions.length} correct (
                {Math.round(100 * (1 - missed.length / questions.length))}%)
              </h2>
              {missed.length > 0 && (
                <>
                  <h3>Review {topic}</h3>
                  <Media
                    role={role}
                    n={moduleIndex}
                    objective={goals.length === 1 ? goals[0] : undefined}
                  />
                  {missed.map((item) => (
                    <details key={item.question}>
                      <summary>{item.question}</summary>
                      <p>{item.choices[item.answer]}</p>
                      <p>{item.why}</p>
                    </details>
                  ))}
                  <button
                    onClick={() => {
                      load(missed);
                      answer([]);
                      pick("Weak areas");
                    }}
                  >
                    Retry missed questions
                  </button>
                </>
              )}
              <button
                className="primary"
                onClick={() =>
                  start(mode === "Challenge" ? mode : "Quick quiz")
                }
              >
                New quiz
              </button>
            </div>
          ) : null}
          {task && (
            <>
              <h2>{task.question}</h2>
              <label>
                Your answer
                <textarea
                  value={draft}
                  maxLength={2400}
                  disabled={busy}
                  onChange={(e) => {
                    write(e.target.value);
                    review(undefined);
                  }}
                />
              </label>
              <small>
                Your answer will be sent for feedback. Leave out personal
                details.
              </small>
              <button
                className="primary"
                disabled={busy || !draft.trim()}
                onClick={evaluate}
              >
                Check my answer
              </button>
              {response && (
                <div className="learnNote">
                  <h3>Feedback</h3>
                  <p>{response.strength}</p>
                  <p>{response.improve}</p>
                  <b>Try next</b>
                  <p>{response.next}</p>
                </div>
              )}
              <details open={revealed}>
                <summary>Check your work</summary>
                {task.checks.map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
                <b>Example solution</b>
                <p>{task.example}</p>
              </details>
              <button disabled={busy} onClick={() => start(mode)}>
                Another exercise
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
