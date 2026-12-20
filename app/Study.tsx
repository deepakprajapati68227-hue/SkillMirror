import { useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  PencilLine,
  ScanLine,
  Speech,
  Shuffle,
  RotateCcw,
} from "lucide-react";
import { activityName } from "./activities";
import type { Session, History } from "./plan";
import { Media } from "./studio";

const stages = {
  Learn: BookOpen,
  Apply: PencilLine,
  Test: ScanLine,
  Explain: Speech,
  Extend: Shuffle,
  Review: RotateCcw,
};

export function Study({
  tasks,
  log,
  role,
  preview,
  toggle,
  retry,
}: {
  tasks: Session["tasks"];
  log: History;
  role: string;
  preview: boolean;
  toggle: (id: string) => void;
  retry: () => void;
}) {
  const [selected, select] = useState<string>();
  const headers = useRef(new Map<string, HTMLButtonElement>());
  const current = selected ?? tasks.find((t) => !log[t.id])?.id;
  return (
    <ol className="studySteps">
      {tasks.map((task, index) => {
        const { id, kind } = task;
        const done = !!log[id],
          open = current === id;
        const Icon = done
          ? Check
          : (stages[kind as keyof typeof stages] ?? BookOpen);
        return (
          <li key={id} data-open={open} data-done={done} data-kind={kind}>
            <button
              className="stepHeader"
              ref={(el) => {
                if (el) headers.current.set(id, el);
                else headers.current.delete(id);
              }}
              aria-expanded={open}
              aria-controls={"activity-" + id}
              onClick={() => select(open ? "" : id)}
            >
              <span className="stepMarker">
                <Icon size={20} aria-hidden />
              </span>
              <span>
                <small>
                  {index + 1}. {kind}
                  {done && " complete"}
                </small>
                <b>{activityName(task)}</b>
              </span>
              <small className="stepDuration">
                <Clock3 size={14} />
                30 min
              </small>
              <ChevronDown size={18} aria-hidden />
            </button>
            <div className="stepBody" id={"activity-" + id} hidden={!open}>
              {open && (
                <>
                  {kind !== "Learn" && <b>{task.title}</b>}
                  <p>{task.note}</p>
                  <Media role={role} n={task.module} objective={task.title} />
                  {task.retry && !done && !preview && (
                    <button onClick={retry}>Try a fresh question</button>
                  )}
                  {!preview && (
                    <button
                      className={done ? "undoStep" : "primary finishStep"}
                      onClick={() => {
                        const next = tasks.find(
                          (t) => t.id !== id && !log[t.id],
                        );
                        toggle(id);
                        select(done ? id : undefined);
                        headers.current
                          .get(done ? id : (next?.id ?? id))
                          ?.focus();
                      }}
                    >
                      {done ? <RotateCcw size={16} /> : <Check size={18} />}
                      {done ? "Undo completion" : "Mark complete"}
                    </button>
                  )}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function PathDial({ percent }: { percent: number }) {
  return (
    <div
      className="pathDial"
      role="progressbar"
      aria-label="Path progress"
      aria-valuenow={percent}
    >
      <svg viewBox="0 0 80 80" aria-hidden>
        <circle cx="40" cy="40" r="35" />
        <circle
          cx="40"
          cy="40"
          r="35"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - percent}
        />
      </svg>
      <b>{percent}%</b>
    </div>
  );
}
