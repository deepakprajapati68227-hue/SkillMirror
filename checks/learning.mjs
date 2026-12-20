import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
process.env.GEMINI_API_KEY = "fake";
process.env.GEMINI_MODEL = "mock";
process.env.GROQ_API_KEY = "fake";
process.env.GROQ_MODEL = "mock";
const { learning, boardURL, posting, learningRoutes, selectQuestions } =
  await import("../backend/learning.mjs");
assert.throws(() => boardURL("https://example.com/test/jobs/123"));
assert.throws(() => boardURL("http://job-boards.greenhouse.io/test/jobs/123"));
assert.equal(
  boardURL("https://boards.greenhouse.io/demo/jobs/123?ref=abc"),
  "https://boards-api.greenhouse.io/v1/boards/demo/jobs/123",
);
assert.equal(
  boardURL("https://jobs.lever.co/demo/abcd1234-abcd-1234-abcd-123456789012"),
  "https://api.lever.co/v0/postings/demo/abcd1234-abcd-1234-abcd-123456789012?mode=json",
);
const req = global.fetch;
const app = express();
app.use(express.json());
learningRoutes(app);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  global.fetch = async (url, opts) => {
    assert.equal(opts.redirect, "error");
    return Response.json({
      jobs: [
        {
          title: "Role A",
          jobUrl:
            "https://jobs.ashbyhq.com/demo/abcd1234-abcd-1234-abcd-123456789012",
          descriptionPlain: "Use databases",
        },
      ],
    });
  };
  assert.match(
    await posting(
      "https://jobs.ashbyhq.com/demo/abcd1234-abcd-1234-abcd-123456789012",
    ),
    /Use databases/,
  );
  const send = (body) =>
    req("http://127.0.0.1:" + server.address().port + "/learn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const vacancy = {
    title: "English to Korean Linguist & Copy Editor", company: "Welo Global",
    location: "Unknown", deadline: "Unknown", formal: [], preferred: [],
    required: ["Korean translation", "Copy editing"], assessment: [],
    eligibility: "Unknown", interview: ["How would you translate this?", "tone", "style", "accuracy"],
  };
  const target = { task: "target", context: JSON.stringify({
    job: vacancy, student: { studying: "Data Science", completedLessons: ["SQL Queries"] },
  }) };
  const draft = {
    modules: Array.from({length:12}, (_,i)=>["Translation "+i,"Read","Translate","Edit","Proofread"]),
    checks: Array(2).fill(["Question","answer","reason"]),
    interviews: Array(2).fill(vacancy.interview),
  };
  let relevant = true;
  const sent = [];
  global.fetch = async (url, opts) => {
    sent.push(opts.body);
    const text = JSON.stringify(opts.body.includes("Review this plan") ? {relevant} : draft);
    return Response.json(url.includes("googleapis") ?
      {candidates:[{content:{parts:[{text}]}}]} : {choices:[{message:{content:text}}]});
  };
  assert.equal((await send(target)).status,200);
  assert.ok(sent.every(body => body.includes("Korean") && !/Data Science|SQL Queries|Python basics/i.test(body)));
  draft.modules[0][0]="Python Basics";
  assert.equal((await send(target)).status,503);
  draft.modules[0][0]="Marketing";
  relevant = false;
  assert.equal((await send(target)).status,503);
  const questions = Array.from({ length: 10 }, (_, i) => ({
    question: "Question " + i,
    answer: i % 4,
    choices: ["A", "B", "C", "D"],
    why: "Reason",
  }));
  for (const choices of [["85","85.0","84.33","86"],["0.5","50%","2","3"]]) {
    assert.deepEqual(selectQuestions([{...questions[0],choices}]),[]);
  }
  let count = 0;
  global.fetch = async (url, opts) => {
    count++;
    const text = JSON.stringify({ items: questions });
    if (url.includes("googleapis"))
      return Response.json({
        candidates: [{ content: { parts: [{ text: "{}" }] } }],
      });
    return Response.json({ choices: [{ message: { content: text } }] });
  };
  assert.equal(
    (await send({ task: "fit", url: "https://example.com/job", context: "{}" }))
      .status,
    422,
  );
  assert.equal(count, 0);
  const formQuiz = await (
    await send({
      task: "quiz",
      context: JSON.stringify({
        lessons: [["HTML", "Label application fields", "Learn"]],
      }),
    })
  ).json();
  assert.equal(formQuiz.items.length, 10);
  const field = formQuiz.items[5];
  assert.equal(field.choices[field.answer], "On the input");
  assert.equal(count, 0);
  const quiz = await send({ task: "quiz", context: "Python" });
  assert.equal((await quiz.json()).items.length, 10);
  assert.equal(count, 3);
  assert.equal(
    selectQuestions([
      {
        ...questions[0],
        question: "Which attribute goes on <label>?",
        choices: ["aria-required", "a", "b", "c"],
        answer: 0,
      },
    ]).length,
    0,
  );
  assert.deepEqual(
    selectQuestions([null, questions[0], ...questions, questions[2]]),
    questions,
  );
  assert.equal(
    selectQuestions([
      {
        ...questions[0],
        question: "What term describes the central value of a dataset?",
      },
    ]).length,
    0,
  );
  questions.pop();
  assert.equal((await send({ task: "quiz", context: "Python" })).status, 503);
  const state = {
    responses: [{ question: "Hobbies?", answer: "Animation" }],
    attempts: [
      {
        role: "Data Science",
        lesson: "2026-01-01",
        date: "2026-01-01",
        correct: 8,
        self: false,
        missed: ["A", "B"],
      },
    ],
  };
  assert.deepEqual(learning.parse(state), state);
  console.log(
    "Job URL handling, quiz minimum, provider fallback and learning state validation passed",
  );
} finally {
  global.fetch = req;
  server.close();
}
