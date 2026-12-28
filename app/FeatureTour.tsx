import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileText,
  Flag,
  MapPin,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
} from "lucide-react";
import { Mark } from "./Mira";
import { asset } from "./showcase";
import { Nia } from "./Nia";

const scenes = [
  [
    "Career discovery",
    "What makes you curious?",
    "Speak or type an answer. Mira asks follow-ups and ranks career matches. Already decided? Pick a path directly.",
  ],
  [
    "Roadmap",
    "Give your goal a route.",
    "Set your study days and hours. Follow the road, open the skill tree or check the next task on your list.",
  ],
  [
    "Lessons & projects",
    "Bring people into a café.",
    "Watch a lesson, save a guide and try a project. Create a post for a café near campus.",
  ],
  [
    "Ask Mira",
    "Stuck? Ask Mira.",
    "Get a hint for the lesson you’re on. Ask a follow-up, listen to the answer or try a new example.",
  ],
  [
    "Practice & revision",
    "Make it stick.",
    "Try a skill check or a hands-on task. Finish the day with a 10-question quiz and revisit what you missed.",
  ],
  [
    "Progress",
    "See a week of work.",
    "Follow your streak, quiz scores and milestones. Save your progress and pick up where you left off.",
  ],
  [
    "Job Fit",
    "Turn a job into a plan.",
    "Add a supported job link, paste a listing or upload a screenshot. Compare skills and preview a new roadmap before you commit.",
  ],
  [
    "Resume review",
    "Show what you built.",
    "Compare your resume with a saved job. Find skills to demonstrate and get specific edits for your project descriptions.",
  ],
  [
    "Mock interviews",
    "Say it out loud.",
    "Practise with Nia or Mira. Choose a difficulty, answer by voice or text and get follow-ups and feedback. Camera preview is optional.",
  ],
  [
    "Applications",
    "Keep every deadline in sight.",
    "Save openings, track each application and practise questions tailored to the job. Come back when it’s time for the next round.",
  ],
] as const;

const delay = (s: number) => ({ "--cue": s + "s" }) as CSSProperties;
function Wave() {
  return (
    <span className="ftWave">
      {[8, 15, 10, 22, 14, 25, 12, 19, 10, 14, 7].map((h, i) => (
        <i key={i} style={{ height: h, animationDelay: i * -0.13 + "s" }} />
      ))}
    </span>
  );
}

function Scene({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <div className="ftSample ftDiscover">
          <div className="ftChat">
            <Mark />
            What do you enjoy doing?
          </div>
          <div className="ftReply ftCue" style={delay(0.65)}>
            <Mic size={16} /> Making posts for local shops.
          </div>
          <div className="ftMatch ftCue" style={delay(1.6)}>
            <small>Career matches</small>
            {[
              "Digital Marketing Specialist",
              "Social Media Manager",
              "Copywriter",
            ].map((s, i) => (
              <div key={s} className="ftRank" style={delay(2 + i * 0.28)}>
                <b>{i + 1}</b>
                {s}
              </div>
            ))}
          </div>
        </div>
      );
    case 1:
      return (
        <div className="ftMap">
          <svg viewBox="0 0 400 240" preserveAspectRatio="none">
            <defs>
              <path
                id="ft-road"
                d="M-5 237 C45 225 26 192 82 192 H252 C370 192 382 119 266 119 H130 C30 119 33 48 138 48 H405"
                fill="none"
              />
            </defs>
            <use href="#ft-road" stroke="#fff" strokeWidth="22" />
            <use
              href="#ft-road"
              stroke="#98b8a2"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <use
              href="#ft-road"
              className="ftDraw"
              stroke="#137257"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
          {["Pick an audience", "Design a post", "Track visits"].map(
            (label, i) => (
              <div
                key={label}
                className="ftPin ftCue"
                style={delay(0.4 + i * 1.15)}
              >
                {i === 2 ? <Flag size={15} /> : <MapPin size={16} />}
                {label}
              </div>
            ),
          )}
        </div>
      );
    case 2:
      return (
        <div className="ftPhoto">
          <img
            loading="lazy"
            src={asset("cafe-poster.svg")}
            alt="A café poster offering two coffees for the price of one"
          />
          <div className="ftFilmLabel">
            <Play fill="currentColor" size={17} />
            <div>
              <small>Café campaign</small>Design a coffee offer
            </div>
            <Bookmark size={18} />
          </div>
        </div>
      );
    case 3:
      return (
        <div className="ftSample">
          <div className="ftChat">
            <Mark />
            Mira · Study mentor
          </div>
          <div className="ftReply ftCue" style={delay(0.5)}>
            How can I track café visits?
          </div>
          <div className="ftBubble ftCue" style={delay(1.25)}>
            Give each post its own code. Count how often customers use it.
          </div>
          <div className="ftChat ftCue" style={delay(2.3)}>
            <Volume2 size={18} />
            <Wave />
          </div>
        </div>
      );
    case 4:
      return (
        <div className="ftSample">
          <small>Daily quiz · 10 of 10</small>
          <strong>Which number shows how many customers used the offer?</strong>
          {["Likes", "Codes redeemed", "Views"].map((answer, i) => (
            <div
              key={answer}
              className={i === 1 ? "ftOption ftRight" : "ftOption"}
            >
              {answer}
              {i === 1 && (
                <Check size={18} className="ftCue" style={delay(1.5)} />
              )}
            </div>
          ))}
          <div className="ftHint ftCue" style={delay(2.35)}>
            Review again in 3, 7 and 14 days
          </div>
        </div>
      );
    case 5:
      return (
        <div className="ftSample">
          <div className="ftChat">
            <CalendarDays size={18} />
            Your last 7 days
          </div>
          <div className="ftGraph">
            {[36, 56, 25, 70, 48, 92, 74].map((h, i) => (
              <div key={i}>
                <i style={{ height: h + "%", ...delay(0.35 + i * 0.15) }} />
                {"MTWTFSS"[i]}
              </div>
            ))}
          </div>
          <div className="ftBadge ftCue" style={delay(1.75)}>
            <Trophy size={20} />
            First topic complete
          </div>
        </div>
      );
    case 6:
      return (
        <div className="ftSample">
          <div className="ftChat">
            <BriefcaseBusiness size={18} />
            Digital Marketing Intern
          </div>
          <div className="ftScan">Canva · Copywriting · Analytics</div>
          {["Canva", "Copywriting", "Analytics"].map((skill, i) => (
            <div
              key={skill}
              className="ftLine ftCue"
              style={delay(1 + i * 0.38)}
            >
              {skill}
              <b>{["Evidence", "Partial", "Unknown"][i]}</b>
            </div>
          ))}
          <div className="ftHint ftCue" style={delay(2.55)}>
            Preview your roadmap <ArrowRight size={16} />
          </div>
        </div>
      );
    case 7:
      return (
        <div className="ftSample">
          <div className="ftChat">
            <FileText size={18} />
            Resume · Projects
          </div>
          <div className="ftPaper">
            <small>Café campaign</small>
            <div className="ftStrike">Helped promote a café.</div>
            <strong className="ftCue" style={delay(1.45)}>
              Compared two café posts using offer codes. One brought in 18
              visits, the other 6.
            </strong>
          </div>
          <div className="ftHint ftCue" style={delay(2.5)}>
            <CircleCheck size={17} />
            Specific, measurable evidence
          </div>
        </div>
      );
    case 8:
      return (
        <div className="ftInterview">
          <div className="ftPhoto">
            <Nia />
            <div>
              <Wave /> Nia
            </div>
          </div>
          <div>
            <small>Project interview</small>
            <strong>
              Which post brought in more customers? How do you know?
            </strong>
            <div className="ftHint ftCue" style={delay(1.35)}>
              <Camera size={16} /> Camera off
            </div>
            <div className="ftReply ftCue" style={delay(2)}>
              <Mic size={15} /> <Wave />
            </div>
          </div>
        </div>
      );
    default:
      return (
        <div className="ftSample">
          <div className="ftChat">
            <BriefcaseBusiness size={18} />
            Application tracker
          </div>
          <div className="ftPaper">
            <small>Digital Marketing Intern</small>
            {["Saved", "Applied", "Interviewing"].map((s, i) => (
              <div
                key={s}
                className="ftStage ftCue"
                style={delay(0.3 + i * 0.7)}
              >
                <CircleCheck size={16} />
                {s}
              </div>
            ))}
          </div>
          <div className="ftHint ftCue" style={delay(2.6)}>
            Practise for this role <ArrowRight size={16} />
          </div>
        </div>
      );
  }
}

export function FeatureTour() {
  const root = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [started, start] = useState(false);
  const [index, show] = useState(0);
  const [visible, see] = useState(false);
  const [paused, pause] = useState(false);
  const [manual, setManual] = useState(false);
  const [ended, end] = useState(false);
  const [label, title, body] = scenes[index];
  const playing = visible && !paused && !ended;
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const respect = () => {
      if (reduced.matches) {
        pause(true);
        setManual(true);
      }
    };
    respect();
    let inside = !("IntersectionObserver" in window);
    const sync = () => {
      const inView = inside && !document.hidden;
      if (inView) start(true);
      see(inView);
    };
    const observer = inside
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            inside = entry.intersectionRatio >= 0.32;
            sync();
          },
          { threshold: [0, 0.32] },
        );
    observer?.observe(root.current!);
    sync();
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", respect);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", respect);
    };
  }, []);
  function jump(i: number) {
    show((i + scenes.length) % scenes.length);
    end(false);
    setManual(paused);
  }
  function toggle() {
    if (ended) {
      show(0);
      end(false);
      pause(false);
    } else pause(!paused);
    setManual(false);
  }
  return (
    <section
      className="featureTour"
      aria-label="SkillMirror feature tour"
      id="feature-tour"
      ref={root}
      data-playing={playing}
      data-manual={manual || !started}
      tabIndex={-1}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "SELECT") return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          jump(index + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="ftHead">
        <b>
          <Play size={14} fill="currentColor" />
          Feature tour
        </b>
        <div className="ftPicker">
          <span>
            {String(index + 1).padStart(2, "0")} / {scenes.length}
          </span>
          <label>
            {label}
            <ChevronDown size={16} />
            <select
              aria-label="Choose a feature"
              value={index}
              onChange={(e) => jump(Number(e.target.value))}
            >
              {scenes.map(([s], i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div
        className="ftBody"
        key={index + "-" + manual}
        aria-live={paused ? "polite" : "off"}
        onTouchStart={(e) => {
          const t = e.touches[0];
          swipe.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const from = swipe.current;
          swipe.current = null;
          if (!from) return;
          const t = e.changedTouches[0],
            dx = t.clientX - from.x;
          if (
            Math.abs(dx) > 55 &&
            Math.abs(dx) > 2 * Math.abs(t.clientY - from.y)
          )
            jump(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="ftCopy">
          <h2>
            {title.split(" ").map((s, i) => (
              <span key={i} style={delay(0.055 * i)}>
                {s}{" "}
              </span>
            ))}
          </h2>
          <p>{body}</p>
        </div>
        <div
          className="ftWindow"
          role="group"
          aria-label={"Sample screen for " + label}
        >
          <div className="ftBar">
            <img
              src={asset("skillmirror-mark.svg")}
              width={22}
              height={22}
              alt=""
            />
            {label}
            <small>Example</small>
          </div>
          <Scene index={index} />
        </div>
      </div>
      <div className="ftControls">
        <button
          type="button"
          aria-label="Previous feature"
          onClick={() => jump(index - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          className="ftToggle"
          aria-label={
            ended ? "Replay tour" : paused ? "Play tour" : "Pause tour"
          }
          onClick={toggle}
        >
          {ended ? (
            <RotateCcw size={20} />
          ) : paused ? (
            <Play size={18} fill="currentColor" />
          ) : (
            <Pause size={18} fill="currentColor" />
          )}
        </button>
        <button
          type="button"
          aria-label="Next feature"
          onClick={() => jump(index + 1)}
        >
          <ChevronRight />
        </button>
        <div className="ftRail">
          {scenes.map(([s], i) => (
            <button
              key={s}
              type="button"
              title={s}
              aria-label={"Show " + s}
              aria-current={i === index ? "step" : undefined}
              data-done={i < index || ended}
              onClick={() => jump(i)}
            >
              {i === index && !ended && !manual && (
                <i
                  onAnimationEnd={() => {
                    if (index === scenes.length - 1) end(true);
                    else show(index + 1);
                  }}
                />
              )}
            </button>
          ))}
        </div>
        <small>1 min</small>
      </div>
    </section>
  );
}
