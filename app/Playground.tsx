import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Play,
  RotateCcw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Flag,
} from "lucide-react";
import type { stopsFor } from "./road";
import type { History } from "./plan";

export function Burst() {
  return (
    <span className="popBurst" aria-hidden>
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          style={
            {
              "--angle": i * 22.5 + "deg",
              "--reach": 48 + (i % 3) * 18 + "px",
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

const batches = ["ABACB", "CDECD", "EAADE", "ADCDD"];
export function DuplicateGame() {
  const [round, next] = useState(0),
    [picks, mark] = useState<number[]>([]),
    [miss, warn] = useState(false);
  const items = batches[round].split("");
  const repeated = items.map((v, i) => items.indexOf(v) !== i);
  const won = picks.length === repeated.filter(Boolean).length;
  function reset(n: number) {
    mark([]);
    warn(false);
    next(n);
  }
  return (
    <div className="sheet repeatGame">
      <div className="line">
        <b>Application log</b>
        <small>
          Round {round + 1} / {batches.length}
        </small>
      </div>
      <p>
        Keep the first copy of each ID. Tap the later copies to cross them out.
      </p>
      <div className="idPicks">
        {items.map((v, i) => (
          <button
            key={round + "-" + i}
            aria-label={"Entry " + (i + 1) + ", " + v}
            aria-pressed={picks.includes(i)}
            disabled={won || picks.includes(i)}
            onClick={() => {
              warn(!repeated[i]);
              if (repeated[i]) mark([...picks, i]);
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="gameFeedback" role="status">
        {won ? (
          <>
            <Burst />
            <strong>
              {items.length - picks.length} unique applicants
              <span className="smEmoji" aria-hidden="true">
                🎉
              </span>
            </strong>
            <p>Each different ID counts once.</p>
          </>
        ) : miss ? (
          "Keep that one. It’s the first time this ID appears."
        ) : picks.length ? (
          "Good catch. Look for one more."
        ) : (
          "Find the two repeat entries."
        )}
      </div>
      <button
        className="gameAction"
        onClick={() => reset(won ? (round + 1) % batches.length : round)}
      >
        {won
          ? round === batches.length - 1
            ? "Play again"
            : "Next round"
          : "Reset"}
        {won ? <ArrowRight size={16} /> : <RotateCcw size={16} />}
      </button>
    </div>
  );
}

// Constant deceleration of 10 cm/s². The front sensor starts 100 cm from the wall.
export function runModel(v: number, trigger: number, time: number) {
  const cruise = (100 - trigger) / v;
  const braking = Math.min(v / 10, Math.max(0, time - cruise));
  const gap = 100 - v * Math.min(time, cruise) - v * braking + 5 * braking ** 2;
  return {
    gap: Math.max(0, gap),
    finished: gap <= 0 || time >= cruise + v / 10,
  };
}
export function Rover() {
  const [speed, gear] = useState(20),
    [trigger, set] = useState(28),
    [gap, move] = useState(100),
    [mode, phase] = useState("ready");
  const playing = mode === "running",
    success = mode === "done" && Math.abs(gap - 15) <= 2;
  useEffect(() => {
    if (!playing) return;
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let frame = 0,
      start = performance.now();
    function tick(t: number) {
      const pos = runModel(speed, trigger, reduced ? 100 : (t - start) / 380);
      move(pos.gap);
      if (pos.finished) phase("done");
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, trigger]);
  function reset() {
    phase("ready");
    move(100);
  }
  const x = 494 - 4 * gap;
  return (
    <div className="lab">
      <div className="runway">
        <svg
          viewBox="0 0 550 225"
          role="img"
          aria-label={
            "Rover " +
            Math.round(gap) +
            " centimetres from the barrier. Green target zone at 15 centimetres."
          }
        >
          <defs>
            <pattern
              id="labGrid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 20V0H20"
                fill="none"
                stroke="#8ebcaf"
                strokeOpacity=".16"
              />
            </pattern>
            <pattern
              id="hazard"
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(40)"
            >
              <rect width="16" height="16" fill="#ffce67" />
              <rect width="7" height="16" fill="#253e3b" />
            </pattern>
          </defs>
          <rect width="550" height="225" fill="url(#labGrid)" />
          <path d="M0 168H550V225H0" fill="#102f30" />
          <rect
            x="426"
            y="66"
            width="16"
            height="102"
            fill="#7cf0b5"
            opacity=".32"
          />
          <path
            d="M434 65V168"
            stroke="#90f7cb"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <text
            x="434"
            y="49"
            textAnchor="middle"
            fill="#a2ffd8"
            fontWeight="700"
          >
            15 cm
          </text>
          <rect
            x="494"
            y="77"
            width="24"
            height="92"
            rx="4"
            fill="url(#hazard)"
          />
          <path d="M0 168H550" stroke="#85ae9e" strokeWidth="3" />
          {[0, 20, 40, 60, 80, 100].map((n) => (
            <g key={n} transform={"translate(" + (494 - n * 4) + " 169)"}>
              <path d="M0 0V8" stroke="#bad9d0" />
              <text y="29" fill="#bad9d0" textAnchor="middle">
                {n}
              </text>
            </g>
          ))}
          <g transform={"translate(" + (494 - 4 * trigger) + " 0)"}>
            <path d="M0 28V168" stroke="#ffce67" strokeDasharray="3 4" />
            <path d="M-7 18H7L0 28Z" fill="#ffce67" />
            <text y="43" textAnchor="end" x="-7" fill="#ffce67">
              Brake
            </text>
          </g>
          <g transform={"translate(" + x + " 0)"}>
            <path
              d="M-61 109V86M-58 109Q-48 77 -27 106"
              stroke="#e69758"
              strokeWidth="3"
              fill="none"
            />
            <circle cx="-61" cy="85" r="4" fill="#ffd37f" />
            <rect
              x="-78"
              y="105"
              width="72"
              height="34"
              rx="11"
              fill="#ffdc8d"
            />
            <rect
              x="-86"
              y="128"
              width="84"
              height="20"
              rx="6"
              fill="#df904f"
            />
            <rect
              x="-43"
              y="97"
              width="43"
              height="29"
              rx="10"
              fill="#eef7e9"
            />
            <rect
              x="-38"
              y="102"
              width="36"
              height="18"
              rx="7"
              fill="#102f30"
            />
            <path
              d="M-25 108V114M-10 108V114"
              stroke="#80fbe6"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {[-66, -23].map((cx) => (
              <g
                key={cx}
                transform={
                  "translate(" +
                  cx +
                  " 150) rotate(" +
                  ((x - 94) * 180) / (18 * Math.PI) +
                  ")"
                }
              >
                <circle
                  r="17"
                  fill="#0b2226"
                  stroke="#a6c9b9"
                  strokeWidth="2"
                />
                <circle r="10" fill="#729989" />
                <path d="M-8 0H8M0 -8V8" stroke="#cbe4d2" strokeWidth="3" />
              </g>
            ))}
          </g>
        </svg>
        <div className="readout">
          <b>{gap.toFixed(1)} cm left</b>
          <span>
            {mode === "ready"
              ? "Ready"
              : playing
                ? gap > trigger
                  ? "Driving"
                  : "Braking"
                : gap === 0
                  ? "At barrier"
                  : "Stopped"}
          </span>
        </div>
      </div>
      <div className="labDesk">
        <h3>Can you park the rover?</h3>
        <p>
          Stop its nose 15 cm from the barrier. You’ve got 2 cm of wiggle room.
        </p>
        <div className="speedSwitch">
          {[10, 20, 30].map((v) => (
            <button
              key={v}
              disabled={playing}
              aria-pressed={speed === v}
              onClick={() => {
                reset();
                gear(v);
              }}
            >
              {v} cm/s
            </button>
          ))}
        </div>
        <label>
          Brake when <b>{trigger} cm</b> remain
          <input
            type="range"
            min={10}
            max={80}
            disabled={playing}
            value={trigger}
            onChange={(e) => {
              reset();
              set(+e.target.value);
            }}
          />
        </label>
        <div className="labResult" role="status">
          {success ? (
            <>
              <Burst />
              Parked! Try another speed.
              <span className="smEmoji" aria-hidden="true">
                🎯
              </span>
            </>
          ) : mode === "done" ? (
            gap > 17 ? (
              "Too far away. Brake a little later."
            ) : (
              "Too close. Start braking earlier."
            )
          ) : (
            "The faster you go, the longer it takes to stop."
          )}
        </div>
        <button
          className="gameAction"
          onClick={() => {
            reset();
            if (!playing) phase("running");
          }}
        >
          {playing ? <RotateCcw size={16} /> : <Play size={15} />}
          {playing
            ? "Reset run"
            : mode === "done"
              ? "Run again"
              : "Test my settings"}
        </button>
      </div>
    </div>
  );
}

export function Flight({
  stops,
  openModule,
  log,
  go,
}: {
  stops: ReturnType<typeof stopsFor>;
  openModule: (index: number) => void;
  log: History;
  go: (d: string) => void;
}) {
  const [dark, night] = useState(false),
    [chosen, pick] = useState<number | null>(null);
  if (!stops.length) return null;
  const current = stops.findIndex((s) => !s.finished),
    index = Math.min(
      chosen ?? (current < 0 ? stops.length - 1 : current),
      stops.length - 1,
    );
  const stop = stops[index];
  const session =
    stop.days.find((s) =>
      s.tasks.some((t) => t.module === stop.index && !log[t.id]),
    ) || stop.days[0];
  return (
    <section className="flight" data-night={dark}>
      <div className="sky">
        <svg viewBox="0 0 660 220" preserveAspectRatio="none" aria-hidden>
          <circle fill={dark ? "#f9f4d2" : "#ffcf70"} cx="539" cy="59" r="35" />
          {dark &&
            Array.from({ length: 31 }, (_, n) => (
              <circle
                key={n}
                cx={(n * 149) % 658}
                cy={(n * 73) % 110}
                r={n % 3 === 0 ? 2 : 1}
                fill="white"
              />
            ))}
          <path
            fill={dark ? "#446787" : "#95c8bc"}
            d="M0 150L104 55L193 151L345 33L448 142L541 90L660 180V220H0"
          />
          <path
            fill="#f5f9ed"
            d="M285 80L345 33L395 86L359 68L339 79L324 64Z M79 78L104 55L133 86L106 73L99 82Z"
          />
          <path
            fill={dark ? "#215265" : "#519e83"}
            d="M0 100Q120 190 217 117T418 133Q559 183 660 78V220H0"
          />
          <path
            fill={dark ? "#0d353b" : "#1c6355"}
            d="M0 168Q120 97 300 161T660 122V220H0"
          />
          <path
            d="M32 190Q160 143 300 185T628 166"
            stroke="#fff5c7"
            fill="none"
            strokeWidth="2"
            strokeDasharray="4 7"
          />
        </svg>
        <div
          className="airship"
          style={{
            left: 8 + (84 * index) / Math.max(1, stops.length - 1) + "%",
          }}
        >
          <svg viewBox="0 0 80 110" aria-hidden>
            <path
              d="M2 44L34 82M20 43L36 82M60 43L44 82M78 44L46 82"
              fill="none"
              stroke="#263e51"
              strokeWidth="1.7"
            />
            <path
              fill="#f36340"
              d="M1 45C1 -9 79 -9 79 45Q69 37 60 45Q40 36 20 45Q11 37 1 45"
            />
            <path
              fill="#ffe39b"
              d="M20 45Q19 11 40 5Q61 11 60 45Q40 36 20 45"
            />
            <path fill="#f36340" d="M33 41Q33 15 40 5Q47 15 47 41Z" />
            <rect x="26" y="78" width="28" height="24" rx="5" fill="#b25529" />
            <path d="M26 82H54M40 78V102" stroke="#ffdd91" strokeWidth="4" />
          </svg>
        </div>
        <button
          className="skySwitch"
          aria-label="Night sky"
          aria-pressed={dark}
          onClick={() => night(!dark)}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      <div className="flightInfo">
        <div className="homeLine">
          <small>
            <Flag size={15} /> Stop {index + 1} of {stops.length}
          </small>
          <div>
            <button
              aria-label="Previous stop"
              disabled={!index}
              onClick={() => pick(index - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next stop"
              disabled={index === stops.length - 1}
              onClick={() => pick(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div aria-live="polite">
          <h2>{stop.name}</h2>
          <p>
            {stop.done} of {stop.total} tasks complete
          </p>
        </div>
        <input
          aria-label="Explore roadmap stops"
          type="range"
          min="1"
          max={stops.length}
          value={index + 1}
          onChange={(e) => pick(+e.target.value - 1)}
        />
        <button className="browseStop" onClick={() => openModule(stop.index)}>
          View lesson resources
        </button>
        <button onClick={() => go(session.d)}>
          {stop.finished
            ? "Review stop"
            : current === index
              ? "Continue here"
              : "Explore this stop"}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
