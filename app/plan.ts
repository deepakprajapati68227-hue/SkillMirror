import { catalog } from "./catalog";
import { directions } from "./activities";
export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const date = (s: string) => new Date(s + "T12:00:00");
export function plus(s: string, n: number) {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return day(d);
}
export type Settings = {
  role: string;
  start: string;
  months: number;
  hours: number;
  days: number[];
};
export type History = Record<string, string>;
export function schedule(p: Settings, past: Session[] = []): Session[] {
  const end = date(p.start),
    startDay = end.getDate();
  end.setDate(1);
  end.setMonth(end.getMonth() + p.months);
  end.setDate(
    Math.min(
      startDay,
      new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate(),
    ),
  );
  const dates: string[] = [];
  const last = past.at(-1);
  const previous = last?.tasks.at(-1);
  const firstUnit = previous
    ? Math.min(47, previous.unit + (previous.kind === "Learn" ? 0 : 1))
    : 0;
  const blocks = past.reduce((sum, s) => sum + s.tasks.length, 0);
  const remaining = Math.max(
    96 - blocks,
    previous?.unit === 47 ? 0 : (48 - firstUnit) * 2,
  );
  for (
    let d = last ? plus(last.d, 1) : p.start;
    d < day(end) || dates.length * p.hours * 2 < remaining;
    d = plus(d, 1)
  )
    if (p.days.includes(date(d).getDay())) dates.push(d);
  const rounds = ["Learn", "Apply", "Test", "Explain", "Extend", "Review"];
  const total = dates.length * p.hours * 2;
  return dates.map((d, i) => ({
    d,
    tasks: Array.from({ length: p.hours * 2 }, (_, j) => {
      const n = i * p.hours * 2 + j,
        unit = firstUnit + Math.floor((n * (48 - firstUnit)) / total),
        step = n - Math.ceil(((unit - firstUnit) * total) / (48 - firstUnit)),
        module = Math.floor(unit / 4);
      const [topic, url, ...topics] = catalog[p.role][module];
      return {
        id: d + "-" + j,
        retry: false,
        unit,
        topic,
        module,
        url,
        title: topics[unit % 4],
        kind: rounds[step % 6],
        note: directions(topics[unit % 4], step),
      };
    }),
    extra: d >= day(end),
  }));
}
export type Session = {
  d: string;
  extra: boolean;
  tasks: {
    id: string;
    unit: number;
    retry: boolean;
    topic: string;
    module: number;
    url: string;
    title: string;
    kind: string;
    note: string;
  }[];
};
export function streak(plan: Session[], log: History, today: string) {
  let s = 0;
  for (const { d, tasks } of plan) {
    if (d > today) break;
    if (tasks.every((t) => log[t.id] === d)) s++;
    else if (d < today) s = 0;
  }
  return s;
}

export const analyst = "Data Analysis";
export type Attempt = {
  skill: "sql.distinct";
  criterion: "Count each ID once";
  date: string;
  question: number;
  hint: boolean;
  correct: boolean;
  slot?: string;
};
export type RecordPlan = {
  p: Settings;
  log: History;
  attemptsV1?: Attempt[];
  hintV1?: boolean;
  revisionsV1?: { through: string; settings: Settings }[];
};

export function countTrial(index: number) {
  if (index === 0)
    return [
      "A CSV lists student IDs A, B, A, C, B. How many unique students applied?",
      "3",
      "A and B each appear twice. Five applications came from A, B and C.",
    ];
  if (index === 1)
    return [
      "There are 8 applications. Two students applied twice, the rest once. How many people applied?",
      "6",
      "Each repeat adds one extra row. Subtract two from eight.",
    ];
  const size = 2 + ((index * 3) % 5);
  const ids = Array.from(
    { length: size },
    (_, i) => String.fromCharCode(65 + i) + index,
  );
  const rows = [ids[1], ...ids, ids[0], ids.at(-1)];
  return [
    "Workshop check-ins show " +
      rows.join(", ") +
      ". How many different people attended?",
    String(size),
    "Count each attendee once. The unique IDs are " + ids.join(", ") + ".",
  ];
}

export const independent = (a: Attempt) => a.correct && !a.hint;
export function activity(a: Attempt) {
  return independent(a)
    ? "Group applicants by department"
    : "Count distinct applicants";
}

function sessions(record: RecordPlan) {
  const past: Session[] = [];

  for (const { through, settings } of record.revisionsV1 || []) {
    past.push(...schedule(settings, past).filter((s) => s.d <= through));
  }
  return past.concat(schedule(record.p, past));
}

function available(record: RecordPlan, from: string) {
  for (const s of sessions(record)) {
    if (s.d < from) continue;
    const slot = s.tasks.find((t) => !record.log[t.id]);
    if (slot) return slot.id;
  }
}

export function assess(
  record: RecordPlan,
  question: number,
  correct: boolean,
  today: string,
): RecordPlan {
  const attempt: Attempt = {
    skill: "sql.distinct",
    criterion: "Count each ID once",
    date: today,
    question,
    hint: !!record.hintV1,
    correct,
    slot: available(record, today),
  };
  const history = [...(record.attemptsV1 || [])];
  const previous = history.at(-1);
  if (previous?.slot && !record.log[previous.slot])
    history[history.length - 1] = { ...previous, slot: undefined };
  return { ...record, hintV1: false, attemptsV1: [...history, attempt] };
}

export function reschedule(
  record: RecordPlan,
  p: Settings,
  today: string,
): RecordPlan {
  const revisionsV1 = [...(record.revisionsV1 || [])];
  const through = Object.keys(record.log).sort().at(-1)?.slice(0, 10);
  // Keep the original curriculum and streak rules through the last checked day.
  if (through && through > (revisionsV1.at(-1)?.through || ""))
    revisionsV1.push({ through, settings: record.p });
  const next = { ...record, p, revisionsV1 };
  const last = record.attemptsV1?.at(-1);
  if (last && !record.log[last.slot]) {
    next.attemptsV1 = [
      ...record.attemptsV1.slice(0, -1),
      { ...last, slot: available(next, today) },
    ];
  }
  return next;
}

export function studyPlan(record: RecordPlan) {
  const plan = sessions(record);
  if (record.p.role !== analyst) return plan;
  const attempts = record.attemptsV1 || [];
  const assigned = new Map<string, Attempt>();
  for (const a of attempts)
    if (a.slot && (record.log[a.slot] || a === attempts.at(-1)))
      assigned.set(a.slot, a);
  for (const { tasks } of plan)
    for (const task of tasks) {
      const a = assigned.get(task.id);
      if (!a) continue;
      const [topic, url] = catalog[analyst][3];
      const reason = !a.correct
        ? a.hint
          ? "The count was incorrect with a hint."
          : "The distinct count was incorrect."
        : a.hint
          ? "You counted correctly with a hint."
          : "You counted correctly without a hint.";
      const practice = independent(a)
        ? "CS has IDs A, A, B and IT has B, C. Use GROUP BY and COUNT(DISTINCT student_id). Explain why adding department totals overcounts B."
        : "Use COUNT(DISTINCT student_id) to count people. Cross out repeats in D, E, D, F, E. Check that three IDs remain, then try a fresh question.";
      Object.assign(task, {
        topic,
        url,
        module: 3,
        retry: !independent(a),
        kind: "Learn",
        title: activity(a),
        note:
          "Check " +
          (a.question + 1) +
          " (" +
          a.date +
          "). " +
          reason +
          " " +
          practice,
      });
    }
  return plan;
}
