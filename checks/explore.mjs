import assert from "node:assert/strict";
import { onTopic } from "../backend/path.mjs";
import { safeLink, relevance } from "../backend/resources.mjs";
import { once, scheduled } from "../backend/work.mjs";

const role = "Cybersecurity Analyst";
assert.equal(onTopic(role, [["Python Basics"], ["SQL Queries"]]), false);
assert.equal(
  onTopic(role, [["Networks"], ["Incident response"], ["Access controls"]]),
  true,
);
assert.equal(safeLink("https://www.mindluster.com/lesson/342108-video"), true);
assert.equal(
  safeLink("https://www.mindluster.com.example.org/lesson/342108-video"),
  false,
);
assert.equal(safeLink("https://www.mindluster.com/search?q=network"), false);
assert.equal(
  relevance("Pattern drafting", {
    title: "Fashion illustration",
    description: "Design",
  }),
  0,
);
assert.ok(
  relevance("Pattern drafting", {
    title: "Pattern drafting for beginners",
    description: "",
  }) > 0,
);

const five = (fn) => Promise.all(Array.from({ length: 5 }, fn));
let calls = 0;
await five(() => once("same", () => ++calls));
assert.equal(calls, 1);
await once("same", () => ++calls);
assert.equal(calls, 2);
let active = 0,
  peak = 0;
await five(() =>
  scheduled("test", "curriculum", async () => {
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active--;
  }),
);
assert.equal(peak, 3);
assert.equal(active, 0);
console.log("Roadmap relevance, resource links and concurrent requests passed");
