const assert = require("node:assert/strict"),
  ts = require("typescript"),
  fs = require("fs");
const source = fs.readFileSync("app/miraVoice.ts", "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
  },
}).outputText;
const voice = (name, localService = true, lang = "en-US") => ({
  name,
  localService,
  lang,
});
const voices = [
  voice("Microsoft David"),
  voice("Female online", false),
  voice("Microsoft Zira"),
  voice("Microsoft Heera", true, "en-IN"),
];
let spoken;
const synth = {
  getVoices: () => voices,
  speak: (u) => {
    spoken = u;
  },
  cancel: () => {},
};
class Line {
  constructor(text) {
    this.text = text;
  }
}
const api = {};
new Function("exports", "require", "window", "SpeechSynthesisUtterance", js)(
  api,
  () => ({
    useRef: () => ({ current: null }),
    useEffect: (f) => f(),
    useState: (s) => [s, () => {}],
  }),
  { speechSynthesis: synth, SpeechSynthesisUtterance: Line },
  Line,
);
assert.equal(api.chooseMiraVoice(voices.slice(0, 2)), undefined);
assert.equal(api.chooseMiraVoice(voices.slice(0, 3)), voices[2]);
api.useMiraVoice(1).play("Hi");
assert.equal(spoken.voice, voices[3]);
assert.equal(spoken.pitch, 1.35);
assert.equal(spoken.voice.localService, true);
console.log("Mira local voice selection, cloud exclusion and pitch passed");
