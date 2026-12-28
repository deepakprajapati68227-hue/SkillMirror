import { specialty, authority } from "./specialties";
import { useState, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Heart,
  ArrowUpRight,
  Search,
  Scale,
  X,
  ChartColumn,
  ShieldCheck,
  CodeXml,
  Bot,
  HeartPulse,
  Brain,
  BookOpen,
  Handshake,
  Landmark,
  Briefcase,
  Megaphone,
  Library,
  Palette,
  Film,
  Wrench,
  DraftingCompass,
  Tractor,
  Leaf,
  FlaskConical,
  Plane,
  Utensils,
  Trophy,
  Languages,
  Truck,
  Compass,
} from "lucide-react";
import { catalog } from "./catalog";
import {
  fields,
  roles,
  canonical,
  norm,
  domain,
  related,
  qualification,
} from "./fields";
import { api, type State, type Course } from "./portal";
const unique = (a: string[]) => [...new Set(a)];
type Props = {
  profile: Record<string, string>;
  choose: (role: string, c?: Course) => void;
  initialTitle?: string;
  state: State;
  update: (s: State) => void;
};
const toggled = (arr: string[], r: string) =>
  arr.includes(r) ? arr.filter((k) => k !== r) : [r, ...arr];
const symbols = [
  ChartColumn,
  ShieldCheck,
  CodeXml,
  Bot,
  HeartPulse,
  Brain,
  BookOpen,
  Handshake,
  Landmark,
  Briefcase,
  Megaphone,
  Scale,
  Landmark,
  Library,
  Palette,
  Film,
  Wrench,
  DraftingCompass,
  Tractor,
  Leaf,
  FlaskConical,
  Plane,
  Utensils,
  Trophy,
  Languages,
  Truck,
];
function SymbolFor({ role }: { role: string }) {
  const Icon = symbols[fields.indexOf(domain(role))] || Compass;
  return (
    <span className="roleGlyph">
      <Icon size={21} strokeWidth={1.7} />
    </span>
  );
}
function details(r: string) {
  const field = domain(r);
  return {
    Field: field?.name || "Custom path",
    Specialisation: specialty(r) || r,
    Focus: field?.work || "Review the duties in the proposed roadmap",
    Skills:
      field?.skills ||
      catalog[r]
        ?.slice(0, 3)
        .map((a) => a[0])
        .join(", ") ||
      "Preview to see topics",
    Setting: field?.place || "Varies by employer",
    Qualifications: qualification(r),
    "Try first": field?.project || "Review a sample job description",
  };
}
export function Explore({
  profile,
  state,
  choose,
  update,
  initialTitle = "",
}: Props) {
  const info = state.learning || {},
    fav = info.favourites || [],
    recent = info.recent || [],
    reduced = useReducedMotion();
  const [q, type] = useState(initialTitle),
    [scope, filter] = useState("Explore"),
    [count, show] = useState(10),
    [compare, pick] = useState<string[]>([]),
    [selection, select] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [draft, setDraft] = useState<Course>(),
    [level, setLevel] = useState(profile.level || "Beginner"),
    [region, setRegion] = useState("India");
  const modal = useRef<HTMLDialogElement>(null);
  const saved = Object.keys(state.store.plans);
  const recommendations = unique([
    ...(info.matches || []).map((x) => canonical(x.role)),
    ...related(profile).slice(0, 1),
    "Cybersecurity Analyst",
    "Clinical Psychologist",
    "Chartered Accountant",
    "Graphic Designer",
    "Teacher",
    "Civil Engineer",
    "Journalist",
    "Pilot",
    "Environmental Scientist",
    "Lawyer",
  ]);
  const all = unique([...recommendations, ...roles, ...Object.keys(catalog)]);
  const input = q.trim(),
    target = canonical(input),
    query = norm(input);
  const results = input
    ? unique([
        ...(Object.hasOwn(catalog, input)
          ? [input]
          : all.includes(target)
            ? [target]
            : []),
        ...all.filter((r) =>
          norm(
            r +
              " " +
              (domain(r)?.name || "") +
              " " +
              (domain(r)?.skills || "") +
              " " +
              (specialty(r) || ""),
          ).includes(query),
        ),
      ])
    : scope === "Saved"
      ? saved
      : scope === "Favourites"
        ? fav
        : scope === "Recent"
          ? recent
          : fields.find((f) => f.name === scope)?.roles || all;
  function open(r: string) {
    select(r);
    warn("");
    setDraft(undefined);
    if (
      r &&
      r.length >= 2 &&
      r.length <= 70 &&
      !(r in Object.prototype) &&
      /^[\p{L}\p{N}][\p{L}\p{N} .+#&'()\/-]+$/u.test(r)
    )
      update({
        ...state,
        learning: { ...info, recent: unique([r, ...recent]).slice(0, 20) },
      });
    modal.current?.showModal();
  }
  const official = region === "India" && authority(selection);
  const exists = Object.hasOwn(catalog, selection);
  async function build(index?: number) {
    if (busy) return;
    const role = canonical(selection.replace(/ \(version \d+\)$/, ""));
    if (
      !/^[\p{L}\p{N}][\p{L}\p{N} .+#&'()\/-]{1,69}$/u.test(role) ||
      role in Object.prototype
    )
      return warn("Enter a job title between 2 and 70 characters.");
    wait(true);
    warn("");
    try {
      const { course } = await api("curriculum", {
        role,
        level,
        region,
        refresh: !!draft || exists,
        ...(index != null ? { index, previous: draft } : {}),
      });
      setDraft(course);
      setTimeout(
        () =>
          modal.current
            ?.querySelector(".draftPath")
            ?.scrollIntoView({ block: "start" }),
        50,
      );
    } catch (e) {
      warn(
        e.message === "429"
          ? "Please wait a minute before requesting another roadmap."
          : "We couldn't verify a relevant plan. Try a more specific title or retry. Your saved work is safe.",
      );
    } finally {
      wait(false);
    }
  }
  function confirm() {
    let r = selection;
    if (exists) {
      let i = 2;
      const root = r
        .replace(/ \(version \d+\)$/, "")
        .slice(0, 55)
        .trim();
      do {
        r = root + " (version " + i++ + ")";
      } while (Object.hasOwn(catalog, r));
    }
    choose(r, draft);
  }
  const tabs = ["Explore", "Saved", "Favourites", "Recent"];
  return (
    <section className="hub explorer atlas">
      <div className="exploreSky">
        <h1>Explore careers</h1>
        <p>Find your field, compare roles and try a first project.</p>
      </div>
      <form
        className="atlasSearch"
        onSubmit={(e) => {
          e.preventDefault();
          if (input) open(target);
        }}
      >
        <label>
          <Search size={20} />
          <input
            aria-label="Career title"
            placeholder="Search by career, field or skill"
            value={q}
            onChange={(e) => {
              type(e.target.value);
              show(10);
            }}
            maxLength={70}
          />
          {input && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => type("")}
            >
              <X size={18} />
            </button>
          )}
        </label>
        <button className="primary" disabled={input.length < 2}>
          Preview career
        </button>
      </form>
      <div className="filters">
        {tabs.map((c) => (
          <button
            key={c}
            aria-pressed={!input && scope === c}
            onClick={() => {
              filter(c);
              type("");
              show(10);
            }}
          >
            {c}
          </button>
        ))}
        <select
          aria-label="Browse by field"
          value={tabs.includes(scope) || input ? "" : scope}
          onChange={(e) => {
            filter(e.target.value || "Explore");
            type("");
            show(10);
          }}
        >
          <option value="">All {fields.length} fields</option>
          {fields.map((f) => (
            <option key={f.name}>{f.name}</option>
          ))}
        </select>
      </div>
      <div className="line">
        <h2>
          {input
            ? results.length + " suggestions"
            : scope === "Explore"
              ? info.matches?.length
                ? "Your matches and other fields"
                : "Explore across fields"
              : scope}
        </h2>
        <button
          className="choice compareBtn"
          disabled={compare.length < 2}
          onClick={() => open("")}
        >
          <Scale size={17} /> Compare ({compare.length}/3)
        </button>
      </div>
      {compare.length > 0 && (
        <div className="compareTray">
          {compare.map((r) => (
            <button key={r} onClick={() => pick(toggled(compare, r))}>
              {r} <X size={15} />
            </button>
          ))}
        </div>
      )}
      {!results.length && (
        <p>
          {input
            ? "No exact match yet. Use Preview career to try a custom title."
            : "No careers here yet. Explore a role or use the heart to save it."}
        </p>
      )}
      <motion.div
        className="roleList"
        key={scope + input}
        initial={reduced ? false : { opacity: 0.65, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        {results.slice(0, count).map((r) => (
          <div className="roleLine" key={r}>
            <button className="roleMain" onClick={() => open(r)}>
              <SymbolFor role={r} />
              <span>
                <small>
                  {domain(r)?.name || "Personal plan"}
                  {saved.includes(r) ? " · Saved" : ""}
                </small>
                <strong>{r}</strong>
                {specialty(r) && <small>{specialty(r)}</small>}
              </span>
              <ArrowUpRight size={19} />
            </button>
            <button
              aria-pressed={fav.includes(r)}
              aria-label={"Favourite " + r}
              onClick={() =>
                update({
                  ...state,
                  learning: { ...info, favourites: toggled(fav, r) },
                })
              }
            >
              <Heart
                size={19}
                fill={fav.includes(r) ? "currentColor" : "none"}
              />
            </button>
            <label>
              <input
                type="checkbox"
                aria-label={"Compare " + r}
                checked={compare.includes(r)}
                disabled={!compare.includes(r) && compare.length >= 3}
                onChange={() => pick(toggled(compare, r))}
              />
              Compare
            </label>
          </div>
        ))}
      </motion.div>
      {results.length > count && (
        <button className="choice" onClick={() => show(count + 10)}>
          Show more ({results.length - count} remaining)
        </button>
      )}
      <dialog
        className="pathDialog"
        ref={modal}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="line">
          <h2>{selection || "Compare careers"}</h2>
          <button
            aria-label="Close preview"
            disabled={busy}
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
        </div>
        {!selection ? (
          <div className="compareColumns">
            {compare.map((r) => (
              <article key={r}>
                <h3>{r}</h3>
                {Object.entries(details(r)).map(([k, v]) => (
                  <p key={k}>
                    <b>{k}</b>
                    <br />
                    {v}
                  </p>
                ))}
                <button className="primary" onClick={() => open(r)}>
                  Explore role
                </button>
              </article>
            ))}
          </div>
        ) : (
          <>
            {domain(selection) && (
              <div className="fieldBrief">
                {Object.entries(details(selection)).map(([k, v]) => (
                  <div key={k}>
                    <b>{k}</b>
                    <p>{v}</p>
                  </div>
                ))}
              </div>
            )}
            {official && (
              <p>
                <a href={official[1]} target="_blank" rel="noreferrer">
                  Check entry requirements · {official[0]}
                </a>
              </p>
            )}
            {exists && (
              <button
                className="choice"
                disabled={busy}
                onClick={() => choose(selection)}
              >
                Open existing roadmap
              </button>
            )}
            {!selection.startsWith("Job ") && (
              <>
                <p>
                  Only your career title, level and region go into a new plan.
                  Leave personal details out.
                </p>
                <div className="actions">
                  <label>
                    Experience
                    <select
                      disabled={busy}
                      value={level}
                      onChange={(e) => {
                        setLevel(e.target.value);
                        setDraft(undefined);
                      }}
                    >
                      {["Beginner", "Intermediate", "Advanced"].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Region
                    <select
                      disabled={busy}
                      value={region}
                      onChange={(e) => {
                        setRegion(e.target.value);
                        setDraft(undefined);
                      }}
                    >
                      {[
                        "India",
                        "United Kingdom",
                        "United States",
                        "Australia",
                        "Canada",
                        "Global",
                      ].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    disabled={busy}
                    className="primary"
                    onClick={() => build()}
                  >
                    {busy
                      ? "Checking topics…"
                      : exists || draft
                        ? "Regenerate roadmap"
                        : "Build roadmap preview"}
                  </button>
                </div>
                {error && <p role="alert">{error}</p>}
                {draft && (
                  <div className="draftPath">
                    <h3>Proposed learning path</h3>
                    {draft.modules.map(([title, ...tasks], i) => (
                      <details key={i}>
                        <summary>
                          {i + 1}. {title}
                        </summary>
                        <ul>
                          {tasks.map((t, j) => (
                            <li key={j}>{t}</li>
                          ))}
                        </ul>
                        <button disabled={busy} onClick={() => build(i)}>
                          Off topic? Replace this module
                        </button>
                      </details>
                    ))}
                    <p>
                      {exists
                        ? "Your original roadmap and progress will stay saved. "
                        : ""}
                      Review qualifications with the relevant authority before
                      enrolling.
                    </p>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={confirm}
                    >
                      {exists
                        ? "Start as a separate version"
                        : "Confirm and start"}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
