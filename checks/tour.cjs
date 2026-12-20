// Render the real scenes and drive the player with a synthetic animation clock.
// Loaded from screens.cjs, which registers the app's TypeScript modules.
const assert = require("node:assert/strict");
const fs = require("fs");
const ts = require("typescript");
const { renderToStaticMarkup } = require("react-dom/server");
const js = ts.transpileModule(fs.readFileSync("app/FeatureTour.tsx", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const state = [];
let cursor, observer, effect, visibility;
const hooks = {
  useState(value) {
    const n = cursor++;
    if (!(n in state)) state[n] = value;
    return [state[n], (v) => (state[n] = v)];
  },
  useRef(value) {
    const n = cursor++;
    return (state[n] ??= { current: value });
  },
  useEffect(f) {
    effect = f;
  },
};
const doc = {
  hidden: false,
  addEventListener(_, cb) {
    visibility = cb;
  },
  removeEventListener() {
    visibility = null;
  },
};
const media = {
  matches: false,
  addEventListener() {},
  removeEventListener() {},
};
class Observer {
  constructor(fn) {
    observer = fn;
  }
  observe() {}
  disconnect() {
    observer = null;
  }
}
const api = {};
new Function(
  "exports",
  "require",
  "window",
  "document",
  "matchMedia",
  "IntersectionObserver",
  js,
)(
  api,
  (id) =>
    id === "react"
      ? hooks
      : id.startsWith("./")
        ? require("../app/" + id.slice(2) + ".tsx")
        : require(id),
  { IntersectionObserver: Observer },
  doc,
  () => media,
  Observer,
);
function render() {
  cursor = 0;
  return api.FeatureTour();
}
function find(test, node = render()) {
  if (Array.isArray(node)) {
    for (const child of node) {
      const v = find(test, child ?? null);
      if (v) return v;
    }
    return;
  }
  if (!node?.props) return;
  if (test(node.props)) return node.props;
  if (node.props.children) return find(test, node.props.children);
}
const click = (label) => find((p) => p["aria-label"] === label).onClick();
const current = () => find((p) => p["aria-current"] === "step")["aria-label"];
const advance = () => find((p) => p.onAnimationEnd).onAnimationEnd();
assert.equal(render().props["data-playing"], false);
let cleanup = effect();
observer([{ intersectionRatio: 0.9 }]);
assert.equal(render().props["data-playing"], true);
doc.hidden = true;
visibility();
assert.equal(render().props["data-playing"], false);
doc.hidden = false;
visibility();
click("Pause tour");
assert.equal(render().props["data-playing"], false);
click("Play tour");
const scenes = new Set();
for (let i = 0; i < 10; i++) {
  scenes.add(current());
  const html = renderToStaticMarkup(render());
  assert.match(html, /Sample screen for/);
  if (i === 2) assert.match(html, /robotics-workbench.webp/);
  if (i === 8) {
    assert.match(html, /Loading Nia/);
    assert.doesNotMatch(html, /interviewer\.webp/);
  }
  advance();
}
assert.equal(scenes.size, 10);
click("Replay tour");
assert.equal(current(), "Show Career discovery");
click("Previous feature");
assert.equal(current(), "Show Applications");
render().props.onKeyDown({
  target: { tagName: "SECTION" },
  key: "ArrowRight",
  preventDefault() {},
});
assert.equal(current(), "Show Career discovery");
const body = find((p) => p.className === "ftBody");
body.onTouchStart({ touches: [{ clientX: 180, clientY: 90 }] });
body.onTouchEnd({ changedTouches: [{ clientX: 30, clientY: 91 }] });
assert.equal(current(), "Show Roadmap");
click("Show Job Fit");
assert.equal(current(), "Show Job Fit");
cleanup();
assert.equal(observer, null);
assert.equal(visibility, null);
state.length = 0;
media.matches = true;
render();
cleanup = effect();
observer([{ intersectionRatio: 0.9 }]);
assert.equal(render().props["data-manual"], true);
assert.equal(render().props["data-playing"], false);
cleanup();
console.log(
  "Ten tour scenes, controls, replay, swipe, keyboard, hidden tab and reduced motion passed",
);
