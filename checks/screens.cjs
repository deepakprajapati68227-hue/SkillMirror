const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const { createElement: h } = require("react");
const { renderToStaticMarkup: html } = require("react-dom/server");
// Compile the workspace component as a test export, without changing Next's page exports.
require.extensions[".tsx"] = require.extensions[".ts"] = (mod, file) => {
  let source = fs.readFileSync(file, "utf8");
  if (file.endsWith("page.tsx")) source += "\nexport {Workspace};";
  if (file.endsWith("portal.tsx"))
    source += "\nexport {initial,demo,Tutorial,tourSteps};";
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  mod._compile(result.outputText, file);
};
const { default: Home, Workspace } = require("../app/page.tsx");
const { initial, demo, install } = require("../app/portal.tsx");
const render = (state, start) =>
  html(
    h(Workspace, { user: demo, state, start, update: () => {}, end: () => {} }),
  );
const { Landing } = require("../app/landing.tsx");
function CheckActions() {
  const signup = () => "register",
    demo = () => "demo";
  const tree = Landing({ signup, demo, busy: false });
  const actions = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    if (node.type === "button") {
      const destination = node.props.onClick();
      const label = html(node)
        .replace(/<[^>]+>/g, "")
        .trim();
      assert.equal(
        destination,
        label === "Demo Account" ? "demo" : "register",
        label,
      );
      actions.push(destination);
    }
    visit(node.props.children);
  }
  visit(tree);
  assert.equal(actions.filter((x) => x === "demo").length, 1);
  assert.ok(actions.filter((x) => x === "register").length >= 10);
  return null;
}
html(h(CheckActions));
const landing = html(h(Home));
assert.match(landing, /href="#feature-tour"/);
assert.match(landing, /id="feature-tour"/);
require("./tour.cjs");
assert.match(landing, /Demo Account/);
assert.match(landing, /Find the two repeat entries/);
assert.match(landing, /Which post brought in more customers/);
const { runModel } = require("../app/Playground.tsx");
for (const [speed, point] of [
  [10, 20],
  [20, 35],
  [30, 60],
]) {
  assert.equal(runModel(speed, point, 0).gap, 100);
  assert.equal(runModel(speed, point, 20).gap, 15);
}
assert.equal(runModel(30, 10, 20).gap, 0);
assert.match(landing, /Sample interview/);
assert.match(landing, /cafe-poster.svg/);
assert.match(landing, /skillmirror-logo.svg/);
assert.match(landing, /Before you start/);
assert.match(landing, /Explore the library/);
const { Tutorial, tourSteps } = require("../app/portal.tsx");
assert.deepEqual(
  tourSteps.filter((s) => s.group).map((s) => s.group),
  ["Careers", "Learning", "Practice", "Applications"],
);
assert.match(html(h(Tutorial, { isDemo: true, close() {} })), /Asha/);
assert.doesNotMatch(html(h(Tutorial, { isDemo: false, close() {} })), /Asha/);
assert.match(landing, /Create account/);
assert.doesNotMatch(landing, /free afternoon/);
const state = initial(demo);
const surveyWith = (question) =>
  render(
    { ...state, discoveryV3: [1], learning: { adaptive: { 1: question } } },
    3,
  );
const old = surveyWith({
  question:
    "When evaluating a new database or storage engine, what factor do you examine first?",
  choices: [
    "analysis",
    "building systems",
    "creative design",
    "helping people",
    "strategy",
    "physical devices",
  ],
});
assert.doesNotMatch(old, /When evaluating a new database/);
const fresh = surveyWith({
  question: "Your team is migrating data. Which task would you most enjoy?",
  choices: [
    "Test data recovery procedures",
    "Review database performance logs",
    "Prepare the implementation timeline",
    "Build automated migration scripts",
  ],
  interests: [1, 0, 4, 1],
});
assert.match(fresh, /Test data recovery procedures/);
assert.match(fresh, /Build automated migration scripts/);
console.log(
  "Discovery screenshot regression and variable option counts passed",
);
const settingsField = (s) =>
  render(s, 3)
    .split('id="discovery-settings"')[1]
    .split("Personalised follow-ups")[0];
assert.match(settingsField(state), /checked/);
assert.doesNotMatch(
  settingsField({ ...state, learning: { personalised: false } }),
  /checked/,
);
assert.match(render(state, 3), /Discovery settings/);

for (const page of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15])
  assert.doesNotMatch(
    render(state, page),
    /\b(?:Groq|Gemini|Whisper|Neon|Orpheus|Bedrock)\b/i,
  );
assert.match(render(state, 12), /10-question quiz/);
assert.match(render(state, 13), /Compare requirements/);
assert.match(render(state, 14), /Application tracker/);
assert.match(render(state, 15), /Review resume/);
assert.match(render(state, 3), /Other answer/);
assert.match(render(state, 3), /Record answer/);
const { reviewDue } = require("../app/Revision.tsx");
const datesForReview = ["2026-01-01", "2026-01-04", "2026-01-08", "2026-01-15"];
for (let i = 0; i <= 4; i++)
  assert.equal(
    reviewDue(
      datesForReview.slice(0, i).map((date) => ({ date })),
      datesForReview[0],
    ),
    datesForReview[i] || "",
  );
const completed = initial(demo);

const rec = completed.store.plans[completed.store.active];
const firstDay = require("../app/plan.ts").studyPlan(rec)[0];
const { activityName, directions } = require("../app/activities.ts");
const setup = "Install a code editor on computer";
assert.match(activityName({ title: setup, kind: "Apply" }), /first file/);
assert.match(directions(setup, 2), /hello.txt/);
assert.doesNotMatch(directions(setup, 2), /edge cases/);
assert.match(
  directions("Write a basic hello world program", 1),
  /separate lines/,
);
const lesson = render(completed, 0);
assert.equal(
  (lesson.match(/class="stepHeader"/g) || []).length,
  firstDay.tasks.length,
);
assert.equal((lesson.match(/class="stepBody" id="[^"]+">/g) || []).length, 1);
assert.match(lesson, /Mark complete/);
rec.log[firstDay.tasks[0].id] = firstDay.d;
assert.match(render(completed, 0), /Choose three new marks/);
delete rec.log[firstDay.tasks[0].id];
assert.match(render(completed, 0), /Use Python to average/);
for (const t of firstDay.tasks) rec.log[t.id] = firstDay.d;
assert.match(render(completed, 0), /Start revision/);
assert.match(render(completed, 12), /First quiz/);
console.log(
  "Daily quiz unlock, spaced reviews, job screens and custom answers passed",
);
assert.match(render(state, 6), /Choose my own career/);
assert.match(render(state, 3), /free afternoon/);
state.learning.discoverySize = 24;
for (let index = 0; index < 24; index++) {
  state.discoveryV3 = Array(index).fill(0);
  assert.match(render(state, 3), new RegExp(index + 1 + " / 24"));
}
state.discoveryV3 = Array(24).fill(3);
assert.equal((render(state, 3).match(/data-rank=/g) || []).length, 5);
delete state.learning.discoverySize;
state.discoveryV3 = Array(20).fill(0);
assert.match(render(state, 3), /1\. Data Science/);
const results = render(
  {
    ...state,
    learning: {
      matches: ["Cloud Engineer", "Cloud Engineering", "Data Science"].map(
        (role) => ({
          role,
          estimate: 75,
          why: "Building systems",
          gap: "Networks",
          next: "Draw a diagram",
        }),
      ),
    },
  },
  3,
);
assert.equal((results.match(/class="matchList"/g) || []).length, 1);
assert.equal((results.match(/data-rank=/g) || []).length, 6);
assert.equal((results.match(/Cloud Engineer/g) || []).length, 1);
assert.doesNotMatch(
  results,
  /estimated fit|Analyse all answers|Get AI feedback/,
);
assert.doesNotMatch(render(state, 6), /class="flight"/);
assert.match(render(state, 2), /class="flight"/);
assert.match(render(state, 11), /Quick quiz/);
assert.doesNotMatch(render(state, 11), /Find lectures/);
assert.doesNotMatch(render(state, 13), /Resume text/);
assert.doesNotMatch(render(state, 15), /Job description|Public job link/);
const { Media } = require("../app/Media.tsx");
const role = "Robotics Engineer";
const course = {
  modules: Array.from({ length: 12 }, (_, i) => [
    "Sensors " + i,
    "Read",
    "Build",
    "Explain",
    "Test",
  ]),
  checks: [
    ["Quiz A", "x", "why"],
    ["Quiz B", "y", "why"],
  ],
  interviews: [
    ["Question A", "a", "b", "c"],
    ["Question B", "d", "e", "f"],
  ],
};
install(role, course);
state.courses[role] = course;
state.store.plans[role] = {
  p: { ...state.store.plans["Data Science"].p, role },
  log: {},
};
for (const path of ["Data Science", role]) {
  state.store.active = path;
  for (const v of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11])
    assert.match(render(state, v), /Open menu/);
}
assert.match(render(state, 1), /Sensors 11/);
assert.match(render(state, 4), /Quiz A/);
assert.match(render(state, 5), /Question B/);
assert.match(render(state, 2), /Find lectures/);
const unknown = html(h(Media, { role, n: 0 }));
assert.doesNotMatch(unknown.split("<details")[0], /search_query|google.com/);
const example = "Software Engineer";
install(example, {
  ...course,
  modules: course.modules.map((m, i) =>
    i === 0
      ? [
          "Introduction to Programming",
          "Install a code editor",
          "Write hello world",
          "Run code",
          "Add comments",
        ]
      : m,
  ),
});
const starter = html(h(Media, { role: example, n: 0 }));
assert.match(starter, /class="videoPick"/);
assert.match(starter, /docs.python.org/);
assert.match(
  starter,
  /youtube.com\/results\?search_query=Introduction%20to%20Programming/,
);
assert.doesNotMatch(starter.split("<details")[0], /search_query|google.com/);
assert.match(render(state, 1), /Find my next stop/);
assert.match(render(state, 1), /class="asphalt"/);
assert.match(render(state, 5), /Turn camera on/);
assert.match(render(state, 5), /Loading Nia/);
assert.doesNotMatch(render(state, 5), /interviewer\.webp/);
assert.match(render(state, 8), /My milestones/);
const { stopsFor } = require("../app/road.tsx");
const { studyPlan } = require("../app/plan.ts");
const plan = studyPlan(state.store.plans[role]);
const stops = stopsFor(plan, course.modules, {});
assert.equal(stops.length, 12);
assert.equal(stops.filter((s) => s.finished).length, 0);
const log = {};
for (const session of plan)
  for (const task of session.tasks)
    if (task.module === 0) log[task.id] = session.d;
assert.equal(
  stopsFor(plan, course.modules, log).filter((s) => s.finished).length,
  1,
);

console.log(
  "Landing, dashboard, survey, ranked matches and 11 workspace screens passed for built-in and generated paths",
);

const { homePlan } = require("../app/home.tsx");
const home = render(state, 6);
assert.match(landing, /Find your fit. Build your future./);
assert.match(home, /Your next 7 days/);
assert.match(home, /Next milestone/);
assert.match(home, /Your journey/);
const dates = ["2026-12-18", "2026-12-21"];
const sample = dates.map((d) => ({ d, tasks: [{ id: d }] }));
const fridayDone = { [dates[0]]: dates[0] };
const agenda = homePlan(sample, fridayDone, dates[0]);
assert.equal(agenda.next.d, dates[1]);
assert.equal(agenda.week.length, 7);
assert.equal(agenda.week[0].status, "Done");
assert.equal(agenda.week[1].status, "Rest day");
assert.equal(agenda.week[3].session.d, dates[1]);
assert.equal(homePlan(sample, {}, "2026-12-22").next.d, dates[0]);
assert.equal(
  homePlan(sample, { ...fridayDone, [dates[1]]: dates[1] }, "2026-12-22").next,
  undefined,
);
console.log("Home schedule, rest days, catch-up and completed plan passed");
