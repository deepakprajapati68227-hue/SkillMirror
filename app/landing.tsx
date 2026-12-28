import { Wordmark, Project, Library, Questions } from "./showcase";
import { FeatureTour } from "./FeatureTour";
import { DuplicateGame } from "./Playground";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  GraduationCap,
  Mic,
  PlayCircle,
  CalendarDays,
  Map as MapIcon,
} from "lucide-react";
const Guide = dynamic(() => import("./Guide"), { ssr: false });
const paths = [
  [
    "Data Analysis",
    "Count unique applicants",
    "Build a placement dashboard",
    "Explain a change in hiring",
  ],
  [
    "Digital Marketing",
    "Choose a café audience",
    "Design a social media post",
    "Count visits from each post",
  ],
  [
    "UX Design",
    "Observe a student booking a class",
    "Prototype the booking flow",
    "Run a usability test",
  ],
];
export function Landing({
  signup,
  demo,
  busy,
}: {
  signup: () => void;
  demo: () => void;
  busy: boolean;
}) {
  const [sample, pick] = useState(1);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const sections =
      root.current.querySelectorAll<HTMLElement>("[data-reveal]");
    // A section returning through the top edge is being approached on an upward scroll.
    // Keep content visible if scripts or motion are disabled.
    const outside = new Map<Element, "up" | "down">();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (!entry.isIntersecting) {
          outside.set(el, entry.boundingClientRect.bottom <= 0 ? "up" : "down");
          el.classList.remove("arrived", "returning");
        } else if (outside.has(el)) {
          const direction = outside.get(el);
          outside.delete(el);
          if (!reduce.matches && !el.matches(":focus-within"))
            el.classList.add(direction === "up" ? "returning" : "arrived");
        }
      }
    });
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <div className="landing" ref={root}>
      <section className="welcome" data-reveal>
        <div className="intro">
          <h1>Find your fit. Build your future.</h1>
          <p>
            Discover careers that suit you. Learn one skill at a time and
            practise for your first interview.
          </p>
          <div className="actions">
            <button className="primary" onClick={signup} disabled={busy}>
              Create account <ArrowRight size={18} />
            </button>
            <button className="demoButton" disabled={busy} onClick={demo}>
              Demo Account
            </button>
          </div>
          <small>Try Asha’s demo. No sign-up needed.</small>
          <a className="tourJump" href="#feature-tour">
            <PlayCircle size={20} /> See SkillMirror in 60 seconds
          </a>
        </div>
        <div className="landscape">
          <div className="guideSlot">
            <Guide follow talk={false} />
          </div>
          <div className="sample">
            <small>Sample learning paths</small>
            <div className="tabs">
              {paths.map(([role], i) => (
                <button
                  key={role}
                  disabled={busy}
                  aria-label={"Create account to explore " + role}
                  data-preview={sample === i}
                  onFocus={() => pick(i)}
                  onMouseEnter={() => pick(i)}
                  onClick={signup}
                >
                  {role}
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
            <ol key={sample}>
              {paths[sample].slice(1).map((task) => (
                <li key={task}>{task}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <FeatureTour />
      <section className="fork" data-reveal>
        <h2>Do you have a job in mind?</h2>
        <div className="routes">
          <button disabled={busy} onClick={signup}>
            <Compass />
            <span>
              <strong>I’m not sure yet</strong>Answer 24 short questions. See
              five careers that match your interests.
            </span>
            <ArrowRight />
          </button>
          <button disabled={busy} onClick={signup}>
            <GraduationCap />
            <span>
              <strong>I know what I want</strong>Skip the questions. Pick a
              career or type a job title to get a study plan.
            </span>
            <ArrowRight />
          </button>
        </div>
      </section>
      <Project signup={signup} busy={busy} />
      <section
        className="story"
        aria-label="A sample Data Analysis learning journey"
      >
        <div className="chapter" data-reveal>
          <div className="copy">
            <h2>
              Can you spot the repeats?
              <span className="smEmoji" aria-hidden="true">
                🔎
              </span>
            </h2>
            <p>Five applications came in. How many people applied?</p>
            <p>
              In Data Analysis, a wrong answer adds a short lesson to your plan.
              Solve a new example on your own to move ahead.
            </p>
            <button onClick={signup} disabled={busy}>
              Try a skill check <ArrowRight size={18} />
            </button>
          </div>
          <div className="example records">
            <DuplicateGame />
          </div>
        </div>
        <div className="chapter reverse" data-reveal>
          <div className="copy">
            <h2>Study when it suits you.</h2>
            <p>
              Choose your days and study for 30 minutes to four hours a day.
            </p>
            <p>
              Follow the road one stop at a time. Tick off each task and see how
              far you’ve come.
            </p>
            <button onClick={signup} disabled={busy}>
              Plan my study time <ArrowRight size={18} />
            </button>
          </div>
          <div className="example calendar">
            <div className="sheet">
              <div className="line">
                <b>Sample week</b>
                <CalendarDays size={21} />
              </div>
              <div className="week">
                {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
                  <span
                    key={i}
                    className={[0, 2, 4].includes(i) ? "study" : ""}
                  >
                    {x}
                  </span>
                ))}
              </div>
              <div className="lesson">
                <PlayCircle /> Mon · SQL essentials <Check />
              </div>
              <div className="lesson">
                <BookOpen /> Wed · Count distinct IDs
              </div>
              <div className="lesson">
                <MapIcon /> Fri · Group by department
              </div>
            </div>
          </div>
        </div>
        <div className="chapter" data-reveal>
          <div className="copy">
            <h2>Practise your answers.</h2>
            <p>
              Read a question or hear it from your interviewer. Type your answer
              or use your microphone.
            </p>
            <p>
              Turn on your camera to see yourself. The preview stays on your
              device. Ask for AI feedback if you want it.
            </p>
            <button onClick={signup} disabled={busy}>
              Practise an interview <ArrowRight size={18} />
            </button>
          </div>
          <div className="example exchange">
            <div>
              <b>
                <Mic size={18} /> Sample interview
              </b>
              <p>Two reports show different totals. What would you check?</p>
              <p>I’d check whether one report counts every submission.</p>
              <p>How would you test that idea?</p>
            </div>
          </div>
        </div>
        <Library signup={signup} busy={busy} />
      </section>
      <Questions />
      <section className="finish" data-reveal>
        <h2>
          Take your first step.
          <span className="smEmoji" aria-hidden="true">
            🌱
          </span>
        </h2>
        <p>Save your plan and pick up where you left off on any device.</p>
        <button className="primary" onClick={signup} disabled={busy}>
          Create account <ArrowRight size={18} />
        </button>
      </section>
      <footer className="line">
        <span className="brand">
          <Wordmark />
        </span>
        <button onClick={signup} disabled={busy}>
          Explore careers <ArrowRight size={18} />
        </button>
      </footer>
    </div>
  );
}
