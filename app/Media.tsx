import { useEffect, useRef, useState } from "react";
import { BookOpen, PlayCircle } from "lucide-react";
import { catalog } from "./catalog";
import clips from "./videos.json";
import { Sources } from "./Enrich";
import { useFeature } from "./remote";
import { asset } from "./showcase";

const builtIn = Object.keys(catalog);
// These direct lessons also work for roadmaps saved before resource selection.
const additional: [RegExp, string, string, string, string][] = [
  [
    /\bgit\b|github|version control/i,
    "Git and GitHub for beginners",
    "RGOj5yH7evk",
    "freeCodeCamp",
    "https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control",
  ],
  [
    /figma|ui design|user interface design/i,
    "Designing interfaces in Figma",
    "jwCmIBJ8Jtc",
    "freeCodeCamp",
    "https://www.figma.com/resource-library/what-is-ui-design/",
  ],
  [
    /\baws\b|cloud (fundamentals|computing|basics)/i,
    "AWS Cloud Practitioner",
    "NhDYbskXRgc",
    "freeCodeCamp",
    "https://aws.amazon.com/what-is-cloud-computing/",
  ],
  [
    /\bjava\b/i,
    "Getting started with Java",
    "eIrMbAQSU34",
    "Programming with Mosh",
    "https://dev.java/learn/getting-started/",
  ],
  [
    /intro(duction)? to programming|programming (fundamentals|basics)|computer science fundamentals/i,
    "Introduction to programming",
    "zOjov-2OZ0E",
    "freeCodeCamp",
    "https://docs.python.org/3/tutorial/introduction.html",
  ],
];
const sequence = [
  [0, 1, 32, 3, 20, 21, 37, 17, 25, 26, 38, 28],
  [0, 1, 32, 3, 20, 21, 37, 17, 33, 23, 31, 24],
  [10, 10, 10, 13, 13, 35, 29, 42, 34, 36, 39, 40],
  [0, 1, 32, 3, 30, 30, 5, 41, 16, 30, 8, 30],
];
const matches: [RegExp, number][] = [
  [/react (hooks|state)/i, 42],
  [/react\b/i, 29],
  [/fastapi/i, 30],
  [/streamlit/i, 31],
  [/sql window/i, 33],
  [/matplotlib/i, 37],
  [/playwright/i, 39],
  [/next\.js/i, 40],
  [/django/i, 11],
  [/javascript/i, 13],
  [/html|\bcss\b/i, 10],
  [/sql joins|relational database/i, 4],
  [/\bsql\b/i, 3],
  [/neural networks?/i, 19],
  [/machine learning/i, 18],
  [/cross.validation/i, 27],
  [/linear regression/i, 28],
  [/missing values/i, 21],
  [/pandas/i, 20],
  [/ci\/cd/i, 15],
  [/probability/i, 17],
  [/conditionals/i, 1],
  [/\bloops\b/i, 2],
  [
    /intro(duction)? to programming|programming (basics|fundamentals)|hello world|variables and data types|python/i,
    0,
  ],
];
export function video(role: string, n: number) {
  const [topic, source, ...goals] = catalog[role][n];
  const fixed = sequence[builtIn.indexOf(role)]?.[n];
  if (fixed === undefined) {
    const extra = additional.find(([pattern]) => pattern.test(topic));
    if (extra) return [extra[1], extra[2], extra[3], extra[4]];
  }
  const selected = source.startsWith("clip:") ? Number(source.slice(5)) : -1;
  const fallback =
    matches.find(([pattern]) => pattern.test(topic)) ??
    matches.find(([pattern]) => pattern.test(goals.join(" ")));
  return (
    clips[fixed ?? fallback?.[1] ?? (clips[selected] ? selected : -1)] ?? [
      topic,
      "",
      "",
      "",
    ]
  );
}
const readings: [RegExp, string][] = [
  [
    /install.*(editor|vs code)|set up.*editor/i,
    "https://code.visualstudio.com/docs/setup/setup-overview",
  ],
  [
    /usability test/i,
    "https://www.nngroup.com/articles/usability-testing-101/",
  ],
  [
    /javascript.*variable/i,
    "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Variables",
  ],
  [
    /hello world|variables and data types|introduction to programming/i,
    "https://docs.python.org/3/tutorial/introduction.html",
  ],
  [
    /davinci resolve/i,
    "https://www.blackmagicdesign.com/products/davinciresolve/training",
  ],
];
const cache = new Map<string, Promise<string[]>>();
function lookup(role: string, topic: string) {
  const key = JSON.stringify({ role, topic: topic.slice(0, 180) });
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(asset("api/lectures"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: key,
      })
        .then(async (r) => {
          if (!r.ok) throw Error();
          const { videos } = await r.json();
          const words = topic
            .toLowerCase()
            .split(/\W+/)
            .filter((w) => w.length > 3);
          const rank = (v: { title: string }) =>
            words.filter((w) => v.title.toLowerCase().includes(w)).length;
          const v = videos.sort(
            (a: { title: string }, b: { title: string }) => rank(b) - rank(a),
          )[0];
          if (!v || !rank(v) || !/^[\w-]{11}$/.test(v.id)) throw Error();
          return [v.title, v.id, v.channel, ""];
        })
        .catch(() => {
          cache.delete(key);
          return [];
        }),
    );
  }
  return cache.get(key)!;
}

export function Media({
  role,
  n,
  objective,
}: {
  role: string;
  n: number;
  objective?: string;
}) {
  const [topic, source] = catalog[role][n];
  const focus = objective ? topic + " " + objective : topic;
  const base = video(role, n);
  const enabled = useFeature("videos");
  const [remote, set] = useState<string[]>([]);
  const [loading, wait] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [play, show] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let current = true;
    set([]);
    wait(false);
    const section = container.current?.closest("details");
    function findLecture() {
      if (base[1] || !enabled || (section && !section.open)) return;
      wait(true);
      lookup(role, focus).then((v) => {
        if (current) {
          set(v);
          wait(false);
        }
      });
    }
    findLecture();
    section?.addEventListener("toggle", findLecture);
    return () => {
      section?.removeEventListener("toggle", findLecture);
      current = false;
    };
  }, [role, focus, enabled, base[1]]);
  const [name, id, author, publisher] = remote.length ? remote : base;
  const direct = readings.find(([pattern]) => pattern.test(focus))?.[1];
  const baseGuide = builtIn.includes(role)
    ? "https://" + source
    : direct || publisher;
  const guide = baseGuide;
  return (
    <div className="media" ref={container}>
      {id && (
        <button
          className="videoPick"
          onClick={() => {
            show(true);
            dialog.current?.showModal();
          }}
        >
          <img
            src={"https://i.ytimg.com/vi/" + id + "/mqdefault.jpg"}
            alt=""
            referrerPolicy="no-referrer"
            loading="lazy"
            width={112}
            height={63}
            onError={(e) => (e.currentTarget.hidden = true)}
          />
          <span>
            <b>
              <PlayCircle size={17} /> {name}
            </b>
            <small>{author}</small>
          </span>
        </button>
      )}
      {guide && (
        <a href={guide} target="_blank" rel="noreferrer">
          <BookOpen size={16} />
          Read guide
        </a>
      )}
      {!id && (
        <small role="status">
          {loading
            ? "Finding a lecture…"
            : "No recommended video for this topic yet."}
        </small>
      )}
      <Sources key={focus} role={role} topic={focus} />
      {id && (
        <dialog className="movie" ref={dialog} onClose={() => show(false)}>
          <div className="line">
            <h3>{name}</h3>
            <button onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <p>
            {author} · {topic}
          </p>
          {play && (
            <iframe
              title={name}
              src={"https://www.youtube-nocookie.com/embed/" + id}
              allowFullScreen
            />
          )}
          <a
            target="_blank"
            rel="noreferrer"
            href={"https://www.youtube.com/watch?v=" + id}
          >
            Watch on YouTube
          </a>
          {publisher && (
            <a target="_blank" rel="noreferrer" href={publisher}>
              Publisher’s lesson
            </a>
          )}
        </dialog>
      )}
    </div>
  );
}
