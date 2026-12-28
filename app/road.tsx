import { Art } from "./Enrich";
import { useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Flag,
  List,
  Trees,
  Mountain,
  Trophy,
  Star,
  Footprints,
  X,
} from "lucide-react";
import type { Session, History } from "./plan";
import { date } from "./plan";

const label = (value: string) =>
  date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
type Props = {
  plan: Session[];
  modules: string[][];
  log: History;
  go: (s: string) => void;
};
export function stopsFor(plan: Session[], modules: string[][], log: History) {
  return modules
    .map(([name], index) => {
      const days = plan.filter((day) =>
        day.tasks.some((t) => t.module === index),
      );
      const tasks = days.flatMap((d) =>
        d.tasks.filter((t) => t.module === index),
      );
      const done = tasks.filter((t) => log[t.id]).length;
      return {
        name,
        index,
        days,
        done,
        total: tasks.length,
        finished: !!tasks.length && done === tasks.length,
      };
    })
    .filter((s) => s.total);
}
export function Milestones({ plan, modules, log }: Omit<Props, "go">) {
  const stops = stopsFor(plan, modules, log);
  const finished = stops.filter((s) => s.finished).length;
  const badges = [
    {
      title: "First step",
      detail: "Finish one task",
      earned: plan.some((s) => s.tasks.some((t) => log[t.id])),
      Icon: Footprints,
    },
    {
      title: "First stop",
      detail: "Finish one topic",
      earned: finished > 0,
      Icon: Flag,
    },
    {
      title: "Halfway",
      detail: "Finish half the topics",
      earned: finished * 2 >= stops.length,
      Icon: Star,
    },
    {
      title: "At the summit",
      detail: "Finish all topics",
      earned: finished === stops.length,
      Icon: Trophy,
    },
  ];
  return (
    <section className="awards">
      <h2>My milestones</h2>
      <p>
        {badges.filter((b) => b.earned).length} of {badges.length} earned
      </p>
      <div>
        {badges.map(({ title, detail, earned, Icon }) => (
          <div key={title} data-earned={earned}>
            <Art
              id={
                Icon === Trophy
                  ? "trophy"
                  : Icon === Flag
                    ? "triangular_flag"
                    : Icon === Star
                      ? "star"
                      : "footprints"
              }
            />
            <h3>{title}</h3>
            <small>{earned ? "Earned" : detail}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
export function Road({ plan, modules, log, go }: Props) {
  const stops = stopsFor(plan, modules, log);
  const current = stops.findIndex((s) => !s.finished);
  const [tree, setTree] = useState(false);
  const [list, setList] = useState(false),
    [chosen, choose] = useState(0);
  const popup = useRef<HTMLDialogElement>(null);
  const stop = stops[chosen] || stops[0];
  const marker = useRef<HTMLButtonElement>(null);
  function open(i: number) {
    choose(i);
    popup.current?.showModal();
    popup.current.scrollTop = 0;
  }
  const branches: number[][] = [];
  for (let i = 0; i < stops.length;) {
    const len = i === 0 || stops.length - i <= 2 ? 1 : 2;
    branches.push(Array.from({ length: len }, (_, k) => i + k));
    i += len;
  }
  const prior = branches[branches.findIndex((b) => b.includes(chosen)) - 1];
  const points = stops.map((_, i) => [35, 50, 65, 50][i % 4]);
  const path = points.reduce(
    (line, x, i) =>
      i
        ? line +
          " C" +
          points[i - 1] +
          " " +
          i +
          " " +
          x +
          " " +
          i +
          " " +
          x +
          " " +
          (i + 0.5)
        : "M" + x + " .5",
    "",
  );
  return (
    <section className="routeView" aria-label="Study route">
      <div className="roadTools">
        <b>
          {stops.filter((s) => s.finished).length} of {stops.length} stops
          complete
        </b>
        <div>
          <button
            aria-pressed={!list && !tree}
            onClick={() => {
              setList(false);
              setTree(false);
            }}
          >
            <Art id="world_map" size={23} />
            Road
          </button>
          <button aria-pressed={tree} onClick={() => setTree(true)}>
            <Trees size={16} /> Skill tree
          </button>
          <button
            aria-pressed={list && !tree}
            onClick={() => {
              setList(true);
              setTree(false);
            }}
          >
            <List size={17} />
            List
          </button>
        </div>
      </div>
      {current < 0 ? (
        <p role="status">You finished the whole path!</p>
      ) : (
        <button
          className="jumpStop"
          onClick={() => {
            marker.current?.focus({ preventScroll: true });
            marker.current?.scrollIntoView({
              block: "center",
              behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
                ? "instant"
                : "smooth",
            });
          }}
        >
          Find my next stop <ChevronRight size={16} />
        </button>
      )}
      {tree ? (
        <>
          <p>
            Explore either branch in each row. The row above is suggested
            preparation. You can open any topic.
          </p>
          <div className="skillTree">
            {branches.map((row, k) => (
              <div key={k}>
                {row.map((i) => {
                  const s = stops[i];
                  return (
                    <button
                      key={i}
                      ref={i === current ? marker : undefined}
                      aria-current={i === current ? "step" : undefined}
                      data-done={s.finished}
                      onClick={() => open(i)}
                    >
                      <b>
                        {i + 1}. {s.name}
                      </b>
                      <small>
                        {s.finished
                          ? "✓ Complete"
                          : i === current
                            ? "Next stop"
                            : s.done + " / " + s.total + " tasks"}
                      </small>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className={list ? "plainStops" : "terrain"}>
          {!list && (
            <svg
              className="asphalt"
              aria-hidden
              viewBox={"0 0 100 " + stops.length}
              preserveAspectRatio="none"
            >
              {[
                ["#fdfbf2", 39],
                ["#52736a", 32],
                ["#fff9da", 2],
              ].map(([stroke, width], i) => (
                <path
                  key={i}
                  vectorEffect="non-scaling-stroke"
                  d={path}
                  fill="none"
                  stroke={String(stroke)}
                  strokeWidth={width}
                  strokeDasharray={i === 2 ? "7 8" : undefined}
                  strokeLinecap="round"
                />
              ))}
            </svg>
          )}
          {stops.map((s, i) => {
            const Icon = i % 4 === 0 ? Trees : Mountain;
            const status = s.finished
              ? "Done"
              : i === current
                ? "Next stop"
                : s.done
                  ? "In progress"
                  : "Upcoming";
            return (
              <div
                key={s.index}
                className="roadRow"
                data-side={points[i] > 50 || i % 4 === 3 ? "left" : "right"}
              >
                {!list && <Icon className="scenery" aria-hidden />}
                <button
                  type="button"
                  className="stopPin"
                  data-done={s.finished}
                  ref={i === current ? marker : undefined}
                  aria-current={i === current ? "step" : undefined}
                  onClick={() => open(i)}
                  style={{ "--x": points[i] + "%" } as React.CSSProperties}
                >
                  <span className="pin">
                    {!list && i === current && (
                      <Footprints
                        className="atlasTraveler"
                        size={27}
                        aria-hidden
                      />
                    )}
                    {s.finished ? (
                      <Check />
                    ) : i === stops.length - 1 ? (
                      <Flag />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="sign">
                    <strong>{s.name}</strong>
                    <small>
                      {status} · {s.done}/{s.total} tasks
                    </small>
                    <progress
                      aria-label={s.name}
                      value={s.done}
                      max={s.total}
                    />
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
      <dialog className="stopSheet" ref={popup} aria-labelledby="stopName">
        <div className="line">
          <b>
            Stop {chosen + 1} of {stops.length}
          </b>
          <button
            aria-label="Close stop"
            onClick={() => popup.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id="stopName">{stop.name}</h2>
        {tree && prior && (
          <p>
            Suggested preparation ·{" "}
            {prior
              .map((i) => stops[i].name + (stops[i].finished ? " ✓" : ""))
              .join(" and ")}
          </p>
        )}
        <p>
          {stop.done} of {stop.total} tasks complete. Choose a day to open it.
        </p>
        <progress value={stop.done} max={stop.total} />
        {stop.days.map((s) => {
          const tasks = s.tasks.filter((t) => t.module === stop.index);
          return (
            <button
              key={s.d}
              className="row"
              onClick={() => {
                popup.current?.close();
                go(s.d);
              }}
            >
              <small>{label(s.d)}</small>
              {[...new Set(tasks.map((t) => t.title))].join(" · ")}
              {tasks.every((t) => log[t.id]) ? <Check /> : <ChevronRight />}
            </button>
          );
        })}
      </dialog>
    </section>
  );
}
