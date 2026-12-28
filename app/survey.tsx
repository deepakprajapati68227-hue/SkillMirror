import { useState, useEffect, useRef } from "react";
import { Recorder } from "./Recorder";
import { learn } from "./learning";
import { usePrompt } from "./miraVoice";
import { validOptions } from "./discoveryOptions.cjs";

import dynamic from "next/dynamic";
import { ArrowRight, Volume2, Settings2 } from "lucide-react";

const Guide = dynamic(() => import("./Guide"), { ssr: false });
import { questions, names } from "./assessment";
import { specialty } from "./specialties";
import { related, suggestions, domain } from "./fields";
function tally(a: number[]) {
  const counts = names.map(() => 0);
  a.forEach((v) => {
    if (v >= 0 && v < 6) counts[v]++;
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

  const total = info.discoverySize || (i ? 20 : 24);
  const prompts = questions;
  const followUp = ai && validOptions(adaptive[i]) ? adaptive[i] : null;
  const q =
    i >= total
      ? undefined
      : followUp
        ? [followUp.question, ...followUp.choices]
        : prompts[i].slice();
  const [picks, setPicks] = useState<number[]>([]);
  const [rating, setRating] = useState(3);
  const multi = !followUp && (i === 6 || i === 14);
  const limit = i === 14 ? 3 : 2;
  const slider = i === 19 && !followUp && total === 24;
  if (i === 5 && !followUp && total === 24)
    q.splice(
      0,
      q.length,
      "You can choose one role on a new project. Which sounds better?",
      "Find out what people need",
      "Build a working model",
    );
  if (slider)
    q.splice(
      0,
      q.length,
      "How much do you enjoy organising a project, from 1 to 5?",
    );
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
    setPicks([]);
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
    setPicks([]);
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
      discoverySize: total === 24 ? 24 : undefined,
      matches: [],
    };
    if (
      ai &&
      text !== "Skipped" &&
      (total === 24 ? [3, 9, 15, 19].includes(i) : i < 15 && i % 3 === 0)
    ) {
      wait(true);
      try {
        const follow = await learn("adapt", {
          student,
          answers: log.slice(-5),
          stage:
            i < 4
              ? "interests"
              : i < 10
                ? "working style"
                : i < 16
                  ? "real-life scenarios"
                  : "career goals",
          previousQuestions: log.map((x) => x.question),
        });
        const normal = (s: string) =>
          s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
        if (
          !log.some((x) => normal(x.question) === normal(follow.question)) &&
          validOptions(follow)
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
    if (
      next.length === total &&
      ai &&
      log.some((r) => r.answer !== "Skipped")
    ) {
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
      /research|analys|science|puzzle|math|evidence/i,
      /repair|build|physical|device|machine|hands.on|engineer/i,
      /art|music|creativ|design|film|writ|draw|story/i,
      /teach|care|help|listen|counsel/i,
      /lead|business|market|negotiat/i,
      /detail|record|budget|organis|account/i,
    ];
    answer(
      tags.findIndex((t) => t.test(value)),
      value,
    );
  }
  const fit = related(profile);
  const interestsText = responses
    .map((r) => r.answer)
    .join(" ")
    .toLowerCase();
  const ranked = (q ? [] : suggestions(profile))
    .map((role) => {
      const f = domain(role)!;
      const profileCodes = f.code.split("").map(Number);
      const weights = [
        7.5, 7.5, 7.5, 7.5, 3.75, 3.75, 3.75, 3.75, 1.25, 1.25, 1.25, 1.25,
        6.25, 6.25, 6.25, 6.25, 3.75, 3.75, 3.75, 3.75, 1.25, 1.25, 1.25, 1.25,
      ];
      const score =
        a.reduce((sum, n, j) => {
          const answers =
            (j === 6 || j === 14) && !adaptive[j]
              ? responses[j]?.answer
                  ?.split(", ")
                  .map((t: string) => prompts[j].indexOf(t) - 1)
                  .filter((k: number) => k >= 0)
              : null;
          const selected = answers?.length ? answers : [n];
          return (
            sum +
            (weights[j] *
              selected.reduce(
                (v: number, c: number, k: number) =>
                  v + ([1, 0.65, 0.3][profileCodes.indexOf(c)] || 0) / (k + 1),
                0,
              )) /
              selected.reduce(
                (v: number, _: number, k: number) => v + 1 / (k + 1),
                0,
              )
          );
        }, 0) +
        (fit.includes(role) ? 10 : 0) +
        (state.scores[role]?.at(-1) ? 5 : 0);
      const affinity = interestsText.includes(role.toLowerCase())
        ? 2
        : (specialty(role) || "")
            .toLowerCase()
            .split(" ")
            .filter((w) => w.length > 4 && interestsText.includes(w)).length;
      return {
        role,
        score,
        affinity,
        why: profileCodes.filter((n) => counts[n]).map((n) => names[n]),
        f,
      };
    })
    .sort((a, b) => b.score - a.score || b.affinity - a.affinity);
  const varied = ranked.filter(
    (r, i) => ranked.findIndex((t) => t.f === r.f) === i,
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
    ...varied.map(({ role, why, f }) => ({
      role,
      why: why.join(", ") || "Worth exploring",
      gap: specialty(role) || f.skills.split(",")[0],
      next: f.project,
    })),
  ]
    .filter((m) => {
      const k = keyFor(m.role);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, total === 24 ? 5 : 6);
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
                        ? "Strengths"
                        : i < 20
                          ? "Career goals"
                          : "Follow-up"}
              </b>
              <div className="discoveryControls">
                <small>
                  {i + 1} / {total}
                </small>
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
            <progress max={total} value={i + 1} />
            <h2 aria-live="polite">
              <span className="promptIn" key={i}>
                {q[0]}
              </span>
            </h2>
            {slider ? (
              <div className="scaleAnswer">
                <input
                  aria-label="Enjoyment"
                  type="range"
                  min="1"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(+e.target.value)}
                />
                <button
                  className="primary"
                  disabled={busy || mic}
                  onClick={() =>
                    answer(rating >= 4 ? 5 : -1, rating + " out of 5")
                  }
                >
                  Continue with {rating} / 5
                </button>
              </div>
            ) : (
              <>
                <small>
                  {multi
                    ? "Select up to " + limit + " in order of preference."
                    : "Choose one or give your own answer."}
                </small>
                <div className="answerGrid">
                  {q.slice(1).map((_, j) => {
                    const n = !followUp && q.length === 7 ? (j + i * 5) % 6 : j;
                    return (
                      <button
                        className="choice"
                        key={q[0] + n}
                        disabled={mic || busy}
                        aria-pressed={multi ? picks.includes(n) : undefined}
                        onClick={() =>
                          multi
                            ? setPicks(
                                picks.includes(n)
                                  ? picks.filter((v) => v !== n)
                                  : picks.length < limit
                                    ? [...picks, n]
                                    : picks,
                              )
                            : answer(followUp?.interests?.[n] ?? n, q[n + 1])
                        }
                      >
                        <span className="letter" aria-hidden>
                          {String.fromCharCode(65 + j)}
                        </span>
                        {multi && picks.includes(n)
                          ? picks.indexOf(n) + 1 + ". "
                          : ""}
                        {q[n + 1]}
                      </button>
                    );
                  })}
                </div>
                {multi && (
                  <button
                    disabled={busy || mic || !picks.length}
                    className="primary"
                    onClick={() =>
                      answer(picks[0], picks.map((n) => q[n + 1]).join(", "))
                    }
                  >
                    Confirm choices
                  </button>
                )}
              </>
            )}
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
                  ? counts.filter((c) => c === counts[lead]).length > 1
                    ? "Your answers point to several interests."
                    : "Your strongest interest is " + names[lead] + "."
                  : "Select a career to explore its roadmap."}{" "}
              These suggestions describe interests, not job readiness.
            </p>
            <div className="interestBars">
              {names.map((name, k) => (
                <label key={name}>
                  {name}
                  <progress
                    aria-label={name}
                    max={Math.max(...counts, 1)}
                    value={counts[k]}
                  />
                  {counts[k]}
                </label>
              ))}
            </div>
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
