import { useState } from "react";
import { learn, type Job, type Fit } from "./learning";
import { install, type State, type Course } from "./portal";
import { catalog } from "./catalog";
import { day, studyPlan, type Session } from "./plan";
type Props = {
  state: State;
  update: (next: State) => void;
  profile: Record<string, string>;
  tab: (n: number) => void;
  view: number;
  plan: Session[];
  interview: (j: Job) => void;
};
const stages = [
  "Saved",
  "Preparing",
  "Applied",
  "Interviewing",
  "Offer",
  "Closed",
];
const clean = (s: string) =>
  s
    .replace(/[^\p{L}\p{N} .+#&'()\/-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
function upload(file: File | undefined, set: (f: File | undefined) => void) {
  return (
    <label>
      Or attach a PDF, PNG or JPEG up to 2 MB
      <input
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        onChange={(e) => set(e.target.files?.[0])}
      />
      {file && <small>Your attachment will be sent for AI analysis.</small>}
    </label>
  );
}
function lines(title: string, items: string[]) {
  return (
    <div>
      <h4>{title}</h4>
      {items.length ? (
        <ul>
          {items.map((x, k) => (
            <li key={k}>{x}</li>
          ))}
        </ul>
      ) : (
        <small>Not specified</small>
      )}
    </div>
  );
}
export function Jobs({
  state,
  update,
  profile,
  tab,
  view,
  plan,
  interview,
}: Props) {
  const info = state.learning || {},
    jobs = info.jobs || [],
    { active, plans } = state.store,
    record = plans[active];
  const [url, link] = useState(""),
    [body, type] = useState(""),
    [evidence, describe] = useState(""),
    [file, attach] = useState<File>(),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [current, select] = useState<Job>(),
    [proposal, preview] = useState<Course>(),
    [resume, report] = useState<Record<string, string[]>>(),
    [target, aim] = useState(jobs.find((j) => j.plan === active)?.id || "");
  const { degree, branch, semester, year, level, goal } = profile;
  const student = {
    degree,
    branch,
    semester,
    graduation: year,
    level,
    goal,
    studying: active,
    completedLessons: [
      ...new Set(
        plan.flatMap((s) =>
          s.tasks.filter((t) => record.log[t.id]).map((t) => t.topic),
        ),
      ),
    ].slice(-18),
    checks: state.scores[active]?.slice(-10),
    quizzes: (info.attempts || [])
      .filter((a) => a.role === active && !a.self)
      .slice(-6)
      .map((a) => ({
        topics: [
          ...new Set(
            plan.find((s) => s.d === a.lesson)?.tasks.map((t) => t.topic) || [],
          ),
        ],
        outOfTen: a.correct,
      })),
    studentReportedSkillsAndProjects: evidence,
  };
  const fit = current?.fit;
  function save(j: Job) {
    const list = jobs.some((x) => x.id === j.id)
      ? jobs.map((x) => (x.id === j.id ? j : x))
      : [j, ...jobs];
    if (list.length > 60) {
      warn("Your tracker has 60 jobs. Remove a closed job before saving.");
      return;
    }
    update({ ...state, learning: { ...info, jobs: list } });
    select(j);
  }
  async function analyse() {
    wait(true);
    warn("");
    preview(undefined);
    report(undefined);
    select(undefined);
    try {
      if (view === 15) {
        const job = jobs.find((j) => j.id === target);
        const result = await learn(
          "resume",
          {
            resume: body,
            target: job
              ? {
                  title: job.fit.title,
                  required: job.fit.required,
                  formal: job.fit.formal,
                }
              : active,
          },
          undefined,
          file,
        );
        if (job) {
          if (
            result.assessment?.length !== job.fit.required.length ||
            result.resumeFormal?.length !== job.fit.formal.length
          )
            throw Error();
          save({
            ...job,
            fit: {
              ...job.fit,
              assessment: result.assessment,
              resumeFormal: result.resumeFormal,
            },
          });
        }
        report(result);
      } else {
        const source = body.trim() || file ? "" : url.trim();
        const result: Fit = await learn(
          "fit",
          { description: body, student },
          source || undefined,
          file,
        );
        select({
          id: crypto.randomUUID(),
          fit: result,
          source,
          status: "Saved",
          due:
            /^\d{4}-\d\d-\d\d$/.test(result.deadline) &&
            Number.isFinite(Date.parse(result.deadline)) &&
            new Date(result.deadline).toISOString().slice(0, 10) ===
              result.deadline
              ? result.deadline
              : "",
        });
      }
    } catch (e) {
      warn(
        e.message === "422"
          ? "Could not read this link. Paste the job description or attach a screenshot."
          : e.message === "file"
            ? "Use a PDF, PNG or JPEG under 2 MB."
            : "Could not analyse this input. Check the content and retry. No plan changes were made.",
      );
    } finally {
      wait(false);
    }
  }
  async function generate() {
    wait(true);
    warn("");
    preview(undefined);
    try {
      const { hours, days, months } = record.p;
      const course = await learn("target", {
        job: fit,
        student: { level },
        deadline: current.due || fit.deadline,
        today: day(),
        hours,
        daysPerWeek: days.length,
        months,
      });
      preview(course);
    } catch {
      warn(
        "We couldn't verify a roadmap for this opening. Please retry. Your saved plans are unchanged.",
      );
    } finally {
      wait(false);
    }
  }
  const baseName = current
    ? "Job " +
      clean(fit.title + " " + fit.company)
        .slice(0, 55)
        .trim()
    : "";
  let name = baseName;
  for (let n = 2; Object.hasOwn(catalog, name); n++)
    name = baseName + " (" + n + ")";
  function confirmPlan(merge: boolean) {
    if (!proposal || !current || Object.hasOwn(catalog, name)) return;
    if (!jobs.some((j) => j.id === current.id) && jobs.length >= 60) {
      warn("Tracker full. Remove a closed job first.");
      return;
    }
    const job = {
      ...current,
      plan: name,
      status: current.status === "Saved" ? "Preparing" : current.status,
    };
    const nextJobs = [job, ...jobs.filter((j) => j.id !== job.id)];
    install(name, proposal);
    update({
      ...state,
      courses: { ...state.courses, [name]: proposal },
      store: {
        active: name,
        plans: {
          ...plans,
          [name]: { p: { ...record.p, start: day(), role: name }, log: {} },
        },
      },
      learning: {
        ...info,
        jobs: nextJobs,
        focus: merge ? { ...info.focus, [active]: job.id } : info.focus,
      },
    });
    tab(1);
  }
  function openPlan(role: string) {
    update({ ...state, store: { ...state.store, active: role } });
    tab(1);
  }
  const saved = current && jobs.some((j) => j.id === current.id);
  const assessed = fit?.assessment || [];
  const evidenceCount = assessed.filter((a) => a.status === "Evidence").length;
  const formal = fit?.resumeFormal;
  const criteria = [...assessed, ...(formal || [])];
  const points = criteria.reduce(
    (sum, a) =>
      sum + (a.status === "Evidence" ? 1 : a.status === "Partial" ? 0.5 : 0),
    0,
  );
  const gaps = assessed.filter((a) => a.status !== "Evidence");
  const complete = !!formal && gaps.length === 0;
  function clearResult() {
    select(undefined);
    report(undefined);
    preview(undefined);
    warn("");
  }
  return (
    <article className="jobs">
      <h2>
        {view === 13
          ? "Job Fit"
          : view === 14
            ? "Application tracker"
            : "Resume review"}
      </h2>
      {view === 13 && (
        <button onClick={() => tab(14)}>
          Application tracker ({jobs.length})
        </button>
      )}
      {view === 14 && <button onClick={() => tab(13)}>Back to Job Fit</button>}
      {view === 14 ? (
        <>
          {!jobs.length && (
            <p>Save an opening in Job Fit to track your application here.</p>
          )}
          {jobs.map((j) => (
            <div className="jobRow" key={j.id}>
              <button
                onClick={() => {
                  select(j);
                  preview(undefined);
                  warn("");
                }}
                disabled={busy}
              >
                <b>{j.fit.title}</b> · {j.fit.company}
              </button>
              <label>
                Status
                <select
                  value={j.status}
                  disabled={busy}
                  onChange={(e) => {
                    preview(undefined);
                    save({ ...j, status: e.target.value });
                  }}
                >
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Deadline
                <input
                  type="date"
                  disabled={busy}
                  value={j.due || ""}
                  onChange={(e) => {
                    preview(undefined);
                    save({ ...j, due: e.target.value });
                  }}
                />
              </label>
              {j.due && j.due < day() && <small>Deadline passed</small>}
              {!j.plan && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Remove this saved opening?")) {
                      update({
                        ...state,
                        learning: {
                          ...info,
                          jobs: jobs.filter((x) => x.id !== j.id),
                        },
                      });
                      select(undefined);
                      preview(undefined);
                    }
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </>
      ) : (
        <>
          {view === 13 ? (
            <>
              <label>
                Public job link
                <input
                  type="url"
                  maxLength={1500}
                  value={url}
                  onChange={(e) => link(e.target.value)}
                  placeholder="https://job-boards.greenhouse.io/…"
                />
              </label>
              <small>
                Direct links from Greenhouse, Ashby and Lever are supported. For
                LinkedIn, Naukri and other sites, paste the posting below.
                Pasted text or a file takes priority over the link.
              </small>
            </>
          ) : (
            <label>
              Compare with
              <select
                disabled={busy}
                value={target}
                onChange={(e) => {
                  clearResult();
                  aim(e.target.value);
                }}
              >
                <option value="">General review · {active}</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.fit.title} · {j.fit.company}
                  </option>
                ))}
              </select>
              <small>
                {target
                  ? "The score and requirement notes will be saved with this opening. You can preview a revised roadmap before confirming."
                  : "Select a saved opening for an eligibility score and a roadmap focused on missing skills."}
              </small>
            </label>
          )}
          <label>
            {view === 13 ? "Job description" : "Resume text"}
            <textarea
              disabled={busy}
              rows={6}
              maxLength={16500}
              value={body}
              onChange={(e) => {
                clearResult();
                type(e.target.value);
              }}
            />
          </label>
          <fieldset
            disabled={busy}
            style={{ border: 0, padding: 0, margin: 0 }}
          >
            {upload(file, (f) => {
              clearResult();
              attach(f);
            })}
          </fieldset>
          {view === 13 && (
            <label>
              Relevant skills, projects and experience
              <textarea
                maxLength={2000}
                value={evidence}
                onChange={(e) => describe(e.target.value)}
                placeholder="What have you built or practised?"
              />
            </label>
          )}
          <p>
            Analysis sends the content above and{" "}
            {view === 13
              ? "study details and recent scores"
              : "your selected target"}{" "}
            for AI review. Remove contact details and sensitive information. Raw
            uploads are not saved in SkillMirror.
          </p>
          <button
            className="primary"
            disabled={
              busy || !(body.trim() || file || (view === 13 && url.trim()))
            }
            onClick={analyse}
          >
            {busy
              ? "Working…"
              : view === 13
                ? "Compare requirements"
                : "Review resume"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {resume && (
        <section className="learnNote">
          {lines("Skills in your resume", resume.skills)}
          {lines("Evidence", resume.evidence)}
          {!fit && lines("Skills to demonstrate", resume.gaps)}
          {lines("Suggested edits", resume.improvements)}
        </section>
      )}
      {fit && (
        <section className="learnNote">
          <h2>{fit.title}</h2>
          <p>
            {fit.company} · {fit.location} · Deadline{" "}
            {current.due || fit.deadline}
          </p>
          {current.source &&
            /^https:\/\/(?:job-boards\.greenhouse\.io|boards\.greenhouse\.io|jobs\.ashbyhq\.com|jobs\.(eu\.)?lever\.co)\//.test(
              current.source,
            ) && (
              <a href={current.source} target="_blank" rel="noreferrer">
                Check original listing
              </a>
            )}
          {formal ? (
            <>
              <h3>
                Resume eligibility score ·{" "}
                {Math.round((100 * points) / criteria.length)}%
              </h3>
              <progress
                aria-label="Resume eligibility score"
                value={points}
                max={criteria.length}
              />
              <p>
                {points} of {criteria.length} points across required skills and
                formal requirements. Evidence earns 1 point, partial evidence ½
                and unknown 0. Preferred skills are excluded.
              </p>
              <small>
                This measures resume evidence only. The employer decides
                eligibility.
              </small>
              {formal.length > 0 && <h4>Formal requirements</h4>}
              {formal.map((a, i) => (
                <details key={i} className="evidence">
                  <summary>
                    {fit.formal[i]}{" "}
                    <small data-found={a.status === "Evidence"}>
                      {a.status}
                    </small>
                  </summary>
                  <p>{a.reason}</p>
                </details>
              ))}
              {complete ? (
                <p>
                  Your resume covers all required skills. No new skill roadmap
                  is needed. Check any outstanding formal requirements
                  separately.
                </p>
              ) : (
                lines(
                  "Skills for your revised roadmap",
                  gaps.map((a) => a.skill),
                )
              )}
            </>
          ) : (
            <>
              {lines("Formal requirements", fit.formal)}
              <p>{fit.eligibility}</p>
              <small>
                Save this opening and select it in Resume review to get an
                eligibility score.
              </small>
            </>
          )}
          <div className="skillComparison">
            {lines("Required skills", fit.required)}
            {lines("Preferred skills", fit.preferred)}
          </div>
          <h3>
            Evidence for {evidenceCount} of {assessed.length} assessed skills
          </h3>
          {assessed.length > 0 && (
            <progress
              aria-label="Skills with evidence"
              max={assessed.length}
              value={evidenceCount}
            />
          )}
          {assessed.map((a, k) => (
            <details className="evidence" key={k}>
              <summary>
                {a.skill}
                <small data-found={a.status === "Evidence"}>{a.status}</small>
              </summary>
              <p>{a.reason}</p>
            </details>
          ))}
          <small>
            AI comparison only. Verify requirements and deadlines with the
            employer. Unknown means more evidence is needed.
          </small>
          <div className="jobTabs">
            {!saved && (
              <button onClick={() => save(current)}>Save opening</button>
            )}
            <button onClick={() => interview(current)}>
              Practise interview
            </button>
            {current.plan && (
              <button onClick={() => openPlan(current.plan)}>
                Open preparation plan
              </button>
            )}
            {!complete && (
              <button className="primary" disabled={busy} onClick={generate}>
                {busy
                  ? "Preparing…"
                  : formal
                    ? "Preview roadmap for missing skills"
                    : current.plan
                      ? "Regenerate preparation plan"
                      : "Preview a roadmap"}
              </button>
            )}
          </div>
          {proposal && (
            <section>
              <h3>Proposed roadmap for {fit.title}</h3>
              {current.plan && (
                <p>
                  Confirming links this opening to the new plan. Your previous
                  plan and progress stay saved.
                </p>
              )}
              {current.due && (
                <p>
                  Your target date is {current.due}.{" "}
                  {current.due < day()
                    ? "This date has passed. Check the listing before starting."
                    : current.due < plan.at(-1)!.d
                      ? "Your target comes before the current study plan ends. Review the priority skills first."
                      : "Verify the application date with the employer."}
                </p>
              )}
              <p>
                Current path · {active}. New plan · {record.p.hours} h per study
                day over {record.p.months} months, extended if needed. Earlier
                deadlines may require prioritising the first topics.
              </p>
              <ol>
                {proposal.modules.map(([title, ...tasks]) => (
                  <li key={title}>
                    <details>
                      <summary>{title}</summary>
                      {tasks.join(" · ")}
                    </details>
                  </li>
                ))}
              </ol>
              <p>
                Both choices open the job roadmap and preserve your work.
                Linking also adds a shortcut from {active}
                {info.focus?.[active]
                  ? " in place of the previous linked track, which remains saved"
                  : ""}
                .
              </p>
              <div className="jobTabs">
                <button className="primary" onClick={() => confirmPlan(false)}>
                  Confirm separate roadmap
                </button>
                <button onClick={() => confirmPlan(true)}>
                  Confirm and link to current roadmap
                </button>
                <button onClick={() => preview(undefined)}>
                  Keep existing roadmap
                </button>
              </div>
            </section>
          )}
        </section>
      )}
    </article>
  );
}
export function Focus({
  state,
  update,
  tab,
}: {
  state: State;
  update: Props["update"];
  tab: Props["tab"];
}) {
  const { active, plans } = state.store,
    info = state.learning;
  const job = info?.jobs?.find((j) => j.id === info.focus?.[active]);
  if (!job?.plan || !plans[job.plan]) return null;
  const record = plans[job.plan];
  const next = studyPlan(record)
    .flatMap((s) => s.tasks)
    .find((t) => !record.log[t.id]);
  return (
    <section className="learnNote">
      <h3>Job preparation · {job.fit.title}</h3>
      <p>{next?.title || "Track completed"}</p>
      <button
        onClick={() => {
          update({ ...state, store: { ...state.store, active: job.plan } });
          tab(1);
        }}
      >
        Open linked track
      </button>
      <button
        onClick={() => {
          const focus = { ...info.focus };
          delete focus[active];
          update({ ...state, learning: { ...info, focus } });
        }}
      >
        Unlink and keep both plans
      </button>
    </section>
  );
}
