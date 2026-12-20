const assert = require("node:assert/strict");
const { schedule, streak, date } = require("../.checks/plan.js");
const { catalog } = require("../.checks/catalog.js");
for (const role of Object.keys(catalog))
  for (const months of [3, 6])
    for (const hours of [0.5, 1, 1.5, 4])
      for (const days of [[1], [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]]) {
        const plan = schedule({
          role,
          months,
          hours,
          days,
          start: "2028-01-31",
        });
        assert(plan.length * hours >= 48);
        assert(
          plan.every(
            (s) =>
              s.tasks.length === hours * 2 && days.includes(date(s.d).getDay()),
          ),
        );
        assert.equal(
          new Set(plan.flatMap((s) => s.tasks.map((t) => t.title))).size,
          48,
        );
        const log = {};
        for (const s of plan.slice(0, 2))
          for (const t of s.tasks) log[t.id] = s.d;
        assert.equal(streak(plan, log, plan[2].d), 2);
        assert.equal(streak(plan, log, plan[3].d), 0);
        for (const t of plan[2].tasks) log[t.id] = plan[3].d;
        assert.equal(streak(plan, log, plan[3].d), 0);
      }
console.log("96 planner configurations passed");

const {
  assess,
  countTrial,
  studyPlan,
  reschedule,
  analyst,
} = require("../.checks/plan.js");
const fri = "2026-12-18";
const mon = "2026-12-21";
const p = { role: analyst, start: fri, hours: 0.5, months: 3, days: [1, 5] };
const legacy = { p, log: { [fri + "-0"]: fri } };
const missed = assess(legacy, 0, false, fri);
const helped = assess({ ...legacy, hintV1: true }, 0, true, fri);
const passed = assess(missed, 1, true, "2026-12-19");
const restored = JSON.parse(JSON.stringify(passed));
for (const test of [missed, helped, restored]) {
  const plan = studyPlan(test);
  assert.deepEqual(plan[0], schedule(p)[0]);
  assert.equal(plan[1].d, mon);
  assert.equal(plan[1].tasks.length, 1);
  assert.equal(plan[1].tasks[0].retry, test !== restored);
  assert.match(plan[1].tasks[0].note, /Check [12] .2026-12-1[89]/);
  assert.equal(streak(plan, test.log, mon), 1);
}
assert.equal(restored.attemptsV1.length, 2);
assert.equal(restored.attemptsV1[1].criterion, "Count each ID once");
assert.equal(
  new Set(Array.from({ length: 20 }, (_, i) => countTrial(i)[0])).size,
  20,
);
const edited = reschedule(missed, { ...p, days: [2], hours: 1 }, fri);
assert.deepEqual(studyPlan(edited)[0], schedule(p)[0]);
assert.equal(edited.attemptsV1[0].slot, "2026-12-22-0");
assert.equal(studyPlan(edited)[1].tasks[0].retry, true);
const finished = { ...missed, log: { ...legacy.log, [mon + "-0"]: mon } };
const newPass = assess(finished, 1, true, mon);
assert.deepEqual(studyPlan(newPass)[1], studyPlan(missed)[1]);
assert.match(studyPlan(newPass)[2].tasks[0].title, /Group applicants/);
const backend = { ...p, role: "Backend Engineering" };
assert.deepEqual(studyPlan({ ...missed, p: backend }), schedule(backend));
console.log("Adaptive practice, history and schedule checks passed");

const slow = schedule(p);
const later = slow[20].d;
const fast = reschedule(
  { p, log: { [later + "-0"]: later } },
  { ...p, hours: 4, days: [1, 2, 3, 4, 5] },
  later,
);
const revised = studyPlan(fast);
assert.ok(revised.reduce((n, s) => n + s.tasks.length, 0) >= 96);
assert.deepEqual(revised.slice(0, 21), slow.slice(0, 21));
assert.equal(
  new Set(revised.flatMap((s) => s.tasks.map((t) => t.unit))).size,
  48,
);
const nextDate = revised[21].d;
fast.log[nextDate + "-0"] = nextDate;
const again = reschedule(fast, p, nextDate);
assert.deepEqual(studyPlan(again).slice(0, 22), revised.slice(0, 22));
console.log("Repeated schedule edits preserve prior sessions and curriculum");
