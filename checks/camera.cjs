// Component tests with synthetic media tracks. No browser permissions or hardware needed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const source = fs.readFileSync("app/interviewer.tsx", "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;
const events = {};
const target = {
  addEventListener: (k, fn) => (events[k] = fn),
  removeEventListener: (k) => delete events[k],
};
const refs = [];
let cursor = 0,
  status,
  cleanup,
  calls = 0,
  stops = 0,
  get;
const hooks = {
  useRef(initial) {
    return (refs[cursor++] ??= { current: initial });
  },
  useState(initial) {
    return [status ?? initial, (v) => (status = v)];
  },
  useEffect(fn) {
    if (!cleanup) cleanup = fn();
  },
};
const components = {};
const api = {
  mediaDevices: {
    getUserMedia: (options) => {
      calls++;
      assert.equal(options.audio, false);
      return get();
    },
  },
};
const track = { stop: () => stops++ };
const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
const preview = { srcObject: null, play: async () => {} };
new Function("exports", "require", "window", "document", "navigator", js)(
  components,
  (id) =>
    id === "react"
      ? hooks
      : id === "next/dynamic"
        ? () => () => null
        : id === "./showcase" || id === "./miraVoice" || id === "./Nia"
          ? {}
          : require(id),
  target,
  target,
  api,
);
function render() {
  cursor = 0;
  const [video, button, label] = components.CameraPreview().props.children;
  video.props.ref.current = preview;
  return {
    click: button.props.onClick,
    hidden: video.props.hidden,
    label: label.props.children,
  };
}
async function run() {
  assert.equal(render().hidden, true);
  assert.equal(calls, 0);
  get = async () => {
    throw Error("denied");
  };
  await render().click();
  assert.match(render().label, /unavailable/);
  get = async () => stream;
  await render().click();
  assert.equal(render().hidden, false);
  assert.equal(preview.srcObject, stream);
  render().click();
  assert.equal(stops, 1);
  assert.equal(preview.srcObject, null);
  await render().click();
  target.hidden = true;
  events.visibilitychange();
  assert.equal(stops, 2);
  target.hidden = false;
  let resolve;
  get = () => new Promise((r) => (resolve = r));
  const pending = render().click();
  render().click();
  resolve(stream);
  await pending;
  assert.equal(stops, 3);
  assert.equal(render().hidden, true);
  get = async () => stream;
  await render().click();
  cleanup();
  assert.equal(stops, 4);
  assert.equal(preview.srcObject, null);
  assert.deepEqual(events, {});
  console.log(
    "Camera opt-in, denial, audio exclusion, stop, tab hiding, cancellation and unmount passed",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
