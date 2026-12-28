import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Check,
  PlayCircle,
  BookOpen,
  Bookmark,
} from "lucide-react";

export const asset = (name: string) =>
  (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/" + name;
export function Wordmark() {
  return (
    <img
      className="wordmark"
      src={asset("skillmirror-logo.svg")}
      width="167"
      height="32"
      alt="SkillMirror"
    />
  );
}

const stages = [
  [
    "Plan",
    "Who’s nearby at 3 pm?",
    "Classes just ended. Think of two friends looking for a place to catch up before their bus arrives.",
    "A student audience",
  ],
  [
    "Design",
    "Give them a reason to stop by",
    "Make a post in Canva. Show two coffees and make the offer and time easy to spot.",
    "A café poster",
  ],
  [
    "Share",
    "Try two captions",
    "Post A says “Coffee break?” Post B says “Bring a friend for a free coffee.” Give each a different offer code.",
    "Two posts to compare",
  ],
  [
    "Check",
    "Count visits, not just likes",
    "Ask the cashier to tally the codes. Each code used at the café counts as one visit.",
    "A campaign report",
  ],
];
function CampaignQuiz() {
  const [answer, pick] = useState("");
  return (
    <div className="cafeQuiz">
      <div>
        <h3>Which post brought in more customers?</h3>
        <p>
          Each offer code was used once per visit. Pick a post to see how it
          did.
        </p>
        <div aria-live="polite">
          {answer && (
            <strong>
              {answer === "B"
                ? "Correct! Post B brought in three times as many visits."
                : "Post A got more likes, but Post B brought in 12 more visits."}
            </strong>
          )}
        </div>
      </div>
      <div className="cafeChoices">
        {[
          ["A", 96, 6],
          ["B", 54, 18],
        ].map(([id, likes, visits]) => (
          <button
            type="button"
            key={id}
            aria-pressed={answer === id}
            onClick={() => pick(String(id))}
          >
            <b>Post {id}</b>
            <span>♥ {likes} likes</span>
            <span>{visits} visits</span>
            <i aria-hidden="true">
              <i style={{ width: (Number(visits) / 18) * 100 + "%" }} />
            </i>
          </button>
        ))}
      </div>
    </div>
  );
}
export function Project({
  signup,
  busy,
}: {
  signup: () => void;
  busy: boolean;
}) {
  const [step, move] = useState(0);
  const [, title, body, outcome] = stages[step];
  return (
    <section data-reveal className="projectStory">
      <div className="projectIntro">
        <h2>Launch a café campaign</h2>
        <p>
          Help a café near campus fill its quiet afternoons. Pick a step to get
          started.
        </p>
      </div>
      <div className="bench">
        <img
          loading="lazy"
          decoding="async"
          width="1200"
          height="800"
          src={asset("cafe-poster.svg")}
          alt="Campus Café poster. Buy one coffee, get one free on weekdays from 3 to 5 pm."
        />
        <div className="projectSteps">
          <div role="group" aria-label="Sample project stages">
            {stages.map(([name], i) => (
              <button
                key={name}
                onClick={() => move(i)}
                aria-pressed={step === i}
              >
                {name}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <div className="stage" key={step}>
              <h3>{title}</h3>
              <p>{body}</p>
              <b>
                <Check size={18} />
                {outcome}
              </b>
            </div>
          </div>
          <button className="projectLink" onClick={signup} disabled={busy}>
            Build my roadmap <ArrowRight size={17} />
          </button>
        </div>
      </div>
      <CampaignQuiz />
    </section>
  );
}
const questions = [
  [
    "Can I explore a career outside my degree?",
    "Yes. Go to Careers and choose Explore careers. Type any job title to get a plan.",
  ],
  [
    "Where do my lessons come from?",
    "Our four starter paths include videos and guides. For new AI plans, we give you links to search for lessons.",
  ],
  [
    "What if I miss a day?",
    "Catch up any time. Late work counts towards your progress. Rest days keep your streak.",
  ],
  [
    "Can I practise without a microphone?",
    "Yes. Read the questions and type your answers. Your camera is optional too.",
  ],
  [
    "What’s the difference between the demo and my account?",
    "The demo lets you try Asha’s profile in this browser. Your own account saves your work across devices.",
  ],
];
export function Questions() {
  return (
    <section className="answers" data-reveal>
      <div>
        <h2>Before you start</h2>
        <p>How your choices, lessons and progress work.</p>
      </div>
      <div>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <ChevronDown aria-hidden size={19} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Library({
  signup,
  busy,
}: {
  signup: () => void;
  busy: boolean;
}) {
  return (
    <div className="chapter reverse" data-reveal>
      <div className="copy">
        <h2>Watch, read, then try it.</h2>
        <p>Find a video and a guide in Lessons. Save them for later.</p>
        <p>
          Learning Python? Try using a loop to count how many students missed
          class.
        </p>
        <button onClick={signup} disabled={busy}>
          Explore the library <ArrowRight size={18} />
        </button>
      </div>
      <div className="example shelf">
        <div className="sheet">
          <div className="line">
            <small>Python foundations</small>
            <Bookmark size={18} />
          </div>
          <h3>Logic and functions</h3>
          <div className="lesson">
            <PlayCircle />
            Watch a worked example
          </div>
          <div className="lesson">
            <BookOpen />
            Read the Python guide
          </div>
          <div className="lesson">
            <Check />
            Test an empty class list
          </div>
        </div>
      </div>
    </div>
  );
}
