const assert = require("node:assert/strict");
const { collectFinals, withoutLoops } = require("../.checks/transcript.js");
const take = collectFinals();
const item = (transcript, isFinal = true) => ({ 0: { transcript }, isFinal });
const first = item("I built a project.");
assert.equal(take({ resultIndex: 0, results: [item("I built", false)] }), "");
assert.equal(take({ resultIndex: 0, results: [first] }), "I built a project.");
assert.equal(take({ resultIndex: 0, results: [first] }), "");
assert.equal(
  take({ resultIndex: 1, results: [first, item("It worked.")] }),
  "It worked.",
);
assert.equal(
  take({ resultIndex: 0, results: [first, item("It worked.")] }),
  "",
);
assert.equal(
  withoutLoops("Very very good. I had had a plan."),
  "Very very good. I had had a plan.",
);
assert.equal(
  withoutLoops("One two three. One two three."),
  "One two three. One two three.",
);
assert.equal(
  withoutLoops("I tested it. I tested it. I tested it. It worked."),
  "I tested it. It worked.",
);
console.log(
  "Transcript final events, repeated callbacks and phrase loop tests passed",
);
