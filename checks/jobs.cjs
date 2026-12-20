const assert = require("node:assert/strict"),
  ts = require("typescript"),
  fs = require("fs");
const js = ts.transpileModule(fs.readFileSync("app/Jobs.tsx", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const api = {},
  cells = [];
let cursor = 0,
  installed = 0;
const hooks = {
  useState(x) {
    const i = cursor++;
    if (!(i in cells)) cells[i] = x;
    return [cells[i], (v) => (cells[i] = v)];
  },
};
const mocks = {
  react: hooks,
  "./plan": { day: () => "2026-01-01" },
  "./catalog": { catalog: {} },
  "./portal": { install: () => installed++ },
  "./learning": { learn: async () => ({ modules: [["Sample", "Test"]] }) },
};
new Function("exports", "require", js)(api, (id) => mocks[id] || require(id));
async function run() {
  for (const merge of [true, false]) {
    cells.length = 0;
    installed = 0;
    let saved;
    const original = {
      p: { hours: 2, days: [1, 2, 3], months: 3 },
      log: { "2025-12-15-0": "2025-12-15" },
    };
    const snapshot = JSON.stringify(original);
    const state = {
      store: { active: "Data Science", plans: { "Data Science": original } },
      scores: {},
      courses: {},
      learning: {
        jobs: [
          {
            id: "job1",
            status: "Saved",
            fit: {
              title: "Developer",
              company: "Demo",
              required: [],
              preferred: [],
              formal: [],
              assessment: [],
            },
          },
        ],
      },
    };
    function action(name) {
      cursor = 0;
      let button;
      function visit(x) {
        if (Array.isArray(x)) return x.forEach(visit);
        if (!x?.props) return;
        if (
          x.type === "button" &&
          JSON.stringify(x.props.children).includes(name)
        )
          button = x.props.onClick;
        visit(x.props.children);
      }
      visit(
        api.Jobs({
          state,
          update: (n) => (saved = n),
          profile: {},
          plan: [],
          view: 14,
          tab: () => {},
        }),
      );
      assert.ok(button, name);
      return button();
    }
    action("Developer");
    await action("Preview a roadmap");
    action("Keep existing roadmap");
    assert.equal(installed, 0);
    assert.equal(saved, undefined);
    await action("Preview a roadmap");
    action(merge ? "Confirm and link" : "Confirm separate");
    assert.equal(installed, 1);
    assert.equal(JSON.stringify(saved.store.plans["Data Science"]), snapshot);
    assert.equal(Object.keys(saved.store.plans).length, 2);
    assert.equal(saved.store.active, saved.learning.jobs[0].plan);
    assert.notEqual(saved.store.active, "Data Science");
    assert.equal(
      saved.learning.focus?.["Data Science"],
      merge ? "job1" : undefined,
    );
    Object.assign(state, saved);
    const prior = state.store.active;
    mocks["./catalog"].catalog[prior] = [];
    action("Developer");
    await action("Regenerate preparation plan");
    action("Confirm separate");
    assert.notEqual(saved.store.active, prior);
    assert.equal(saved.store.active, saved.learning.jobs[0].plan);
    assert.deepEqual(saved.store.plans[prior], state.store.plans[prior]);
  }
  console.log(
    "Job preview, cancellation, separate plan and linked update preserve existing work",
  );
}
run();
