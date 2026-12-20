import { usePrompt } from "./miraVoice";
import { collectFinals } from "./transcript";
import { Media } from "./Media";
export { Media, video } from "./Media";
import { Recorder, Clock } from "./Recorder";
import { Interviewer } from "./interviewer";
import {
  analyst,
  assess,
  countTrial,
  day,
  independent,
  activity,
  RecordPlan,
} from "./plan";
import { Feedback, useFeature } from "./remote";
import { useState, useEffect, useRef } from "react";
import {
  PlayCircle,
  ArrowUpRight,
  BookOpen,
  Volume2,
  Mic,
  ArrowRight,
} from "lucide-react";
import dynamic from "next/dynamic";
import { catalog } from "./catalog";
const Guide = dynamic(() => import("./Guide"), { ssr: false });
const roles = Object.keys(catalog);
const trials = [
  [
    [
      "A model flags 10 applicants. Only 6 are true matches. What is its precision as a percentage?",
      "60",
      "Precision divides true matches by all flags.",
    ],
    [
      "A new model flagged 20 records with 3 false alarms. What percentage were correct?",
      "85",
      "17 of 20 were correct.",
    ],
  ],
  [countTrial(0), countTrial(1)],
  [
    [
      "A clickable div needs keyboard activation. Which native HTML element should you use for this action?",
      "button",
      "A button supports Enter and Space.",
    ],
    [
      "Which HTML attribute connects a label to its input ID?",
      "for",
      "The for attribute points to a matching input ID.",
    ],
  ],
  [
    [
      "A REST endpoint successfully creates a new vacancy. Which HTTP status specifically means Created?",
      "201",
      "201 Created indicates a new resource.",
    ],
    [
      "A request lacks required authentication credentials. Which HTTP status means Unauthorized?",
      "401",
      "401 indicates missing or invalid credentials.",
    ],
  ],
];
const interview = [
  [
    [
      "Your model performs well in training but poorly on new data. How would you investigate?",
      "overfit|variance",
      "validation|holdout|unseen",
      "leakage|leak",
    ],
    [
      "How would you evaluate a model for rare positive cases?",
      "precision",
      "recall",
      "threshold",
    ],
  ],
  [
    [
      "Two reports disagree on applicant totals. What would you check?",
      "duplicate|distinct|unique",
      "date|period|window",
      "filter|criteria",
    ],
    [
      "How would you explain a falling placement rate?",
      "denominator|eligible",
      "cohort|group",
      "trend|period",
    ],
  ],
  [
    [
      "How would you make a form accessible to keyboard users?",
      "label",
      "focus",
      "keyboard|tab",
    ],
    [
      "What would you test in a mobile form?",
      "viewport|screen",
      "touch|target",
      "error|validation",
    ],
  ],
  [
    [
      "How would you prevent duplicate applications when a request is retried?",
      "unique|constraint",
      "idempotency|idempotent",
      "transaction|atomic",
    ],
    [
      "How would you investigate a slow endpoint?",
      "latency|timing",
      "query|index",
      "logs|trace",
    ],
  ],
];
type Scores = Record<string, boolean[]>;
export function Studio({
  mode,
  role,
  scores,
  course,
  recordPlan,
  updatePlan,
  showDay,
  open,
  prepare,
  job,
}: {
  mode: number;
  role: string;
  recordPlan: RecordPlan;
  updatePlan: (value: RecordPlan, scores: Scores) => void;
  showDay: (d: string) => void;
  scores: Scores;
  course?: import("./portal").Course;
  open: (n: number) => void;
  job?: import("./learning").Fit;
  prepare?: (text: string) => void;
}) {
  const r = roles.indexOf(role);
  const ai = useFeature("interview");
  const [recording, record] = useState(false),
    [level, changeLevel] = useState("Standard");
  const [custom, ask] = useState(""),
    [pending, wait] = useState(false),
    [style, selectStyle] = useState(job ? "Job-specific" : "Technical");
  const [input, type] = useState(""),
    [result, grade] = useState(""),
    [round, next] = useState(0),
    [error, warn] = useState(""),
    [mic, listen] = useState(false),
    [first, save] = useState("");
  const rec = useRef<any>(null);
  useEffect(() => {
    return () => {
      const m = rec.current;
      rec.current = null;
      m?.abort();
    };
  }, []);
  const history = scores[role] || [],
    idx = history.length % 2;
  const analysis = role === analyst;
  const last = analysis ? recordPlan.attemptsV1?.at(-1) : undefined;
  const number = Math.max(history.length, (last?.question ?? -1) + 1);
  const trial = analysis
      ? countTrial(number)
      : (course?.checks || trials[r])[idx],
    gap = last ? !independent(last) : history.at(-1) === false;
  const practiceRole = job?.title || role;
  const prompt =
      style === "Job-specific" && job
        ? job.interview
        : style === "Behavioural"
          ? [
              "Tell me about a time you handled conflicting priorities in a team working on a " +
                practiceRole +
                " project.",
              "team",
              "decision",
              "result",
            ]
          : style === "Project"
            ? [
                "Walk me through a " +
                  practiceRole +
                  " project. What did you change after testing it?",
                "goal",
                "test",
                "result",
              ]
            : last && !gap
              ? [
                  "How would you count unique applicants by department and explain why the totals might overlap?",
                  "group|department",
                  "distinct|unique",
                  "overlap|duplicate",
                ]
              : (course?.interviews || interview[r])[gap ? 0 : 1],
    terms = prompt.slice(1);
  const missing = (text: string) =>
    terms.filter(
      (t) =>
        !t.split("|").some((k) =>
          text
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .some((x) => x === k.toLowerCase() || x === k.toLowerCase() + "s"),
        ),
    );
  const follow = missing(first)[0]?.split("|")[0];
  const baseQuestion =
    mode === 4
      ? trial[0]
      : round && custom
        ? custom
        : round
          ? follow
            ? "How would you check " + follow + " in this example?"
            : "Give a concrete example and describe one trade-off."
          : prompt[0];
  const opening =
    prompt[0] +
    (level === "Starter"
      ? " Start with a simple example and define the key terms."
      : level === "Advanced"
        ? " Defend your approach against an alternative and identify one failure case."
        : "");
  const question = mode === 5 && !round ? opening : baseQuestion;
  const mira = usePrompt(mode === 4 && !result ? question : "", "skills");
  const talk = !!mira.playing;
  function abortMic() {
    const m = rec.current;
    rec.current = null;
    listen(false);
    m?.abort();
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && rec.current) abortMic();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  function dictate() {
    if (rec.current) {
      rec.current.stop();
      return;
    }
    const w = window as any,
      R = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!R)
      return warn("Dictation is unavailable here. Type your answer below.");
    const m = (rec.current = new R());
    m.lang = "en-IN";
    const collect = collectFinals();
    m.interimResults = false;
    m.continuous = false;
    m.onresult = (e: any) => {
      if (rec.current !== m) return;
      const part = collect(e);
      if (part) type((old) => (old + " " + part).trim().slice(0, 2500));
    };
    function end() {
      if (rec.current === m) {
        rec.current = null;
        listen(false);
      }
    }
    m.onerror = () => {
      if (rec.current === m) {
        warn(
          "Could not capture audio. Check microphone permissions or type instead.",
        );
        end();
      }
    };
    m.onend = end;
    try {
      warn("");
      m.start();
      listen(true);
    } catch {
      end();
      warn("Dictation could not start. Try again.");
    }
  }
  async function requestFollow() {
    wait(true);
    warn("");
    try {
      const res = await fetch(
        (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/coach",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "followup",
            role,
            question: job
              ? (
                  job.title +
                  " · " +
                  job.required.join(", ") +
                  " · " +
                  question
                ).slice(0, 2450)
              : question,
            answer: input,
          }),
        },
      );
      if (!res.ok) throw Error();
      const { message } = await res.json();
      if (!message || message.length > 900) throw Error();
      ask(message);
      save(input);
      next(1);
      type("");
    } catch {
      warn(
        "AI follow-up unavailable. Choose Next question for local practice.",
      );
    } finally {
      wait(false);
    }
  }
  function submit() {
    if (pending || mic || recording) return;
    if (mode === 4) {
      const ok = analysis
        ? input.trim() === trial[1]
        : input.toLowerCase().replace(/[<>%\s]/g, "") ===
          trial[1].toLowerCase().replace(/[<>%\s]/g, "");
      const s = { ...scores, [role]: [...history, ok] };
      updatePlan(
        analysis ? assess(recordPlan, number, ok, day()) : recordPlan,
        s,
      );
      grade((ok ? "Correct. " : "Expected " + trial[1] + ". ") + trial[2]);
    } else if (!round) {
      save(input);
      next(1);
      type("");
    } else grade("Feedback");
  }
  return (
    <div className={mode === 5 ? "studio mockRoom" : "studio"}>
      {mode === 5 ? (
        <Interviewer
          question={question}
          mic={mic || recording}
          typing={!!input}
          finished={!!result}
        />
      ) : (
        <section className="mentor">
          <Guide talk={talk} />
          <h3>Mira</h3>
          {mira.notice && <small role="status">{mira.notice}</small>}
          <small>Career guide</small>
          <label className="autoRead">
            <input
              type="checkbox"
              checked={mira.auto}
              onChange={(e) => mira.toggle(e.target.checked)}
            />
            Read aloud automatically
          </label>
          {!result && (
            <button onClick={() => mira.play(question)}>
              <Volume2 size={17} />
              {talk ? "Stop" : "Read aloud"}
            </button>
          )}
        </section>
      )}
      <section className="conversation">
        <small>
          {practiceRole +
            " · " +
            (mode === 4
              ? "Skill check"
              : "Original interview practice · " + (round + 1) + " / 2")}
        </small>
        {mode === 5 && !round && !result && (
          <div className="levels">
            <label>
              {job && (
                <strong>
                  {job.title} · {job.company}
                </strong>
              )}{" "}
              Interview type
              <select
                value={style}
                disabled={pending || mic || recording}
                onChange={(e) => {
                  selectStyle(e.target.value);
                  type("");
                }}
              >
                {job && <option>Job-specific</option>}
                <option>Technical</option>
                <option>Behavioural</option>
                <option>Project</option>
              </select>
            </label>
            <label>
              Difficulty
              <select
                disabled={pending || mic || recording}
                value={level}
                onChange={(e) => changeLevel(e.target.value)}
              >
                <option>Starter</option>
                <option>Standard</option>
                <option>Advanced</option>
              </select>
            </label>
          </div>
        )}
        {mode === 5 && !result && (
          <>
            <Clock key={round} />
            <progress
              className="roundBar"
              aria-label="Interview question"
              value={round + 1}
              max={2}
            />
          </>
        )}
        <h2 className="promptIn" key={String(round) + result}>
          {result
            ? mode === 4
              ? "Your result"
              : "Interview review"
            : question}
        </h2>
        {error && <p role="alert">{error}</p>}
        {!result ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {mode === 4 ? (
              <p>
                {history.length} previous attempts ·{" "}
                {history.filter(Boolean).length} correct
              </p>
            ) : (
              <p>
                {last
                  ? "Based on your distinct-count practice. "
                  : gap
                    ? "Based on a recent missed check. "
                    : ""}
                Explain your reasoning. Feedback checks topic mentions only.
              </p>
            )}
            {mode === 4 &&
              analysis &&
              (recordPlan.hintV1 ? (
                <p role="status">
                  Hint: Keep one row per person. Ignore each extra occurrence of
                  their ID.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    updatePlan({ ...recordPlan, hintV1: true }, scores)
                  }
                >
                  Show hint
                </button>
              ))}
            <textarea
              disabled={pending}
              maxLength={mode === 5 ? 2500 : 300}
              key={round}
              aria-label="Your answer"
              placeholder={
                mode === 4 ? "Short answer" : "Type or dictate your answer…"
              }
              value={input}
              onChange={(e) => {
                mira.stop();
                type(e.target.value);
              }}
            />
            {mode === 5 && (
              <>
                <button
                  type="button"
                  disabled={pending || recording}
                  onClick={dictate}
                >
                  <Mic size={16} />
                  {mic ? "Listening · Stop" : "Dictate answer"}
                </button>
                {mic && (
                  <button type="button" onClick={abortMic}>
                    Cancel dictation
                  </button>
                )}
                <small>
                  Browser dictation may send audio to your browser provider.
                </small>
                {ai === "Groq" && (
                  <Recorder
                    key={round}
                    remaining={2500 - input.length - (input.length ? 1 : 0)}
                    busy={mic || pending}
                    lock={record}
                    append={(v) =>
                      type((old) => (old + " " + v).trim().slice(0, 2500))
                    }
                  />
                )}
              </>
            )}
            <button
              className="primary"
              disabled={pending || mic || recording || !input.trim()}
            >
              {mode === 4
                ? "Check answer"
                : round
                  ? "Review answers"
                  : "Next question"}
            </button>
            {mode === 5 && !round && ai && (
              <>
                <small>
                  Optional · Send your answer for a tailored follow-up question.
                  Leave out personal details.
                </small>
                <button
                  type="button"
                  className="choice"
                  onClick={requestFollow}
                  disabled={pending || mic || recording || !input.trim()}
                >
                  {pending ? "Preparing question…" : "Ask an AI follow-up"}
                  <ArrowRight size={16} />
                </button>
              </>
            )}
          </form>
        ) : mode === 4 ? (
          <>
            <p role="status">{result}</p>
            {last && (
              <>
                <p>
                  {last.hint ? "Hint used. " : ""}
                  {last.slot
                    ? "Next practice · " + activity(last)
                    : "No study blocks left in this plan."}
                </p>
                {last.slot && (
                  <button
                    className="choice"
                    onClick={() => showDay(last.slot.slice(0, 10))}
                  >
                    View plan for {last.slot.slice(0, 10)} <ArrowRight />
                  </button>
                )}
              </>
            )}
            <h3>{gap ? "Review before retrying" : "Go further"}</h3>
            <Media
              role={role}
              n={
                course
                  ? idx
                  : analysis
                    ? 3
                    : gap
                      ? [9, 3, 5, 4][r]
                      : [10, 8, 10, 9][r]
              }
            />
            <button
              className="choice"
              onClick={() => {
                type("");
                grade("");
              }}
            >
              Try another question <ArrowRight />
            </button>
            <button onClick={() => open(5)}>Practise an interview</button>
          </>
        ) : (
          <>
            <p>{opening}</p>
            {prepare && (
              <button
                type="button"
                onClick={() =>
                  prepare(
                    (
                      "Help improve my interview answer. Question: " +
                      opening +
                      " Answer: " +
                      first +
                      " Follow-up: " +
                      question +
                      " Response: " +
                      input
                    ).slice(0, 2500),
                  )
                }
              >
                Draft a review with Mira
              </button>
            )}
            <blockquote>{first}</blockquote>
            <p>{question}</p>
            <blockquote>{input}</blockquote>
            <Feedback
              body={{
                task: "interview",
                role,
                question: job
                  ? (job.title + " · " + opening).slice(0, 2400)
                  : opening,
                answer: first,
                followUp: question,
                reply: input,
              }}
            />
            <div className="skillComparison">
              {[true, false].map((review) => {
                const group = terms.filter(
                  (t) => missing(first + " " + input).includes(t) === review,
                );
                return (
                  <section key={String(review)}>
                    <h4>{review ? "Review" : "Mentioned"}</h4>
                    {group.length ? (
                      <ul>
                        {group.map((t) => (
                          <li key={t}>{t.replaceAll("|", " / ")}</li>
                        ))}
                      </ul>
                    ) : (
                      <small>None</small>
                    )}
                  </section>
                );
              })}
            </div>
            <p>
              These are keyword matches. Check whether you explained each
              concept with an example.
            </p>
            {job ? (
              <p>Revisit the role’s requirements · {job.required.join(", ")}</p>
            ) : (
              <Media
                role={role}
                n={
                  course
                    ? idx
                    : analysis
                      ? 3
                      : (gap ? [9, 3, 5, 6] : [9, 11, 2, 10])[r]
                }
              />
            )}
            <button
              onClick={() => {
                ask("");
                next(0);
                type("");
                grade("");
                save("");
              }}
            >
              Retry interview
            </button>
          </>
        )}
      </section>
    </div>
  );
}
