import { useMiraVoice, useReadPreference } from "./miraVoice";
import { useState, useRef, useEffect } from "react";
import { ArrowUp, Minus, Trash2, Map, Mic, Library } from "lucide-react";
import { asset } from "./showcase";
import { useFeature } from "./remote";
type Turn = { question: string; answer: string };
export function Mark({ follow = false }: { follow?: boolean }) {
  const eyes = useRef<SVGPathElement>(null);
  useEffect(() => {
    if (!follow || matchMedia("(prefers-reduced-motion:reduce)").matches)
      return;
    const icon = eyes.current!;
    function track(e: PointerEvent) {
      const box = icon.ownerSVGElement!.getBoundingClientRect();
      icon.style.transform =
        "translate(" +
        2.5 * Math.tanh((e.clientX - box.left - 16) / 180) +
        "px," +
        1.8 * Math.tanh((e.clientY - box.top - 16) / 180) +
        "px)";
    }
    function reset() {
      icon.style.transform = "";
    }
    window.addEventListener("pointermove", track);
    window.addEventListener("blur", reset);
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", track);
      window.removeEventListener("blur", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, [follow]);
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden>
      <path d="M18 4v5" stroke="currentColor" strokeWidth="2" />
      <circle cx="18" cy="4" r="2.6" fill="#f4b771" />
      <rect x="2" y="9" width="32" height="23" rx="10" fill="#fffef6" />
      <rect x="5" y="12" width="26" height="17" rx="8" fill="#113d38" />
      <path
        ref={eyes}
        style={{ transition: "transform .13s ease-out" }}
        d="M12 18v4m12-4v4"
        stroke="#8af0d7"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M16 23q2 3 4 0"
        stroke="#8af0d7"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
export default function Mira({
  role,
  topic,
  page,
  progress,
  jump,
  review,
}: {
  role: string;
  topic: string;
  page: string;
  progress: number;
  jump: (n: number) => void;
  review: { text: string } | null;
}) {
  const mira = useMiraVoice(role);
  const [auto, read] = useReadPreference("chat");
  const enabled = useRef(auto);
  enabled.current = auto;
  const ai = useFeature("interview");
  const ref = useRef<HTMLDialogElement>(null),
    box = useRef<HTMLTextAreaElement>(null),
    log = useRef<HTMLDivElement>(null);
  const [turns, update] = useState<Turn[]>([]),
    [draft, set] = useState(""),
    [pending, wait] = useState("");
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  function open() {
    if (!ref.current?.open) ref.current?.showModal();
    box.current?.focus();
    scroll();
  }
  function scroll() {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }
  useEffect(scroll, [turns, pending]);
  useEffect(() => {
    if (review) {
      set(review.text);
      open();
    }
  }, [review]);
  async function send() {
    const question = draft.trim();
    if (!question || pending || !ai) return;
    const controller = (current.current = new AbortController());
    wait(question);
    set("");
    try {
      const res = await fetch(asset("api/coach"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          task: "mentor",
          role,
          topic,
          question,
          page,
          progress,
          history: turns
            .slice(-3)
            .map((t) => ({ ...t, answer: t.answer.slice(0, 1800) })),
        }),
      });
      if (!res.ok) throw Error();
      const { message } = await res.json();
      if (!message) throw Error();
      update((old) => [...old, { question, answer: message }]);
      if (enabled.current && ref.current?.open)
        mira.play(message, String(turns.length));
    } catch {
      if (!controller.signal.aborted) {
        set(question);
        update((old) => [
          ...old,
          {
            question,
            answer: "I couldn't connect. Try again or open a lesson below.",
          },
        ]);
      }
    } finally {
      if (!controller.signal.aborted) {
        wait("");
        current.current = null;
      }
    }
  }
  return (
    <>
      <button
        className="miraLaunch"
        aria-label="Ask Mira"
        aria-haspopup="dialog"
        onClick={open}
      >
        <Mark follow />
        Ask Mira
      </button>
      <dialog
        onClose={mira.stop}
        ref={ref}
        aria-labelledby="miraTitle"
        className="miraPanel"
      >
        <header>
          <Mark />
          <div>
            <b id="miraTitle">Mira</b>
            <small>
              {page} · {progress}% complete
            </small>
          </div>
          <button
            title="Clear conversation"
            aria-label="Clear conversation"
            onClick={() => {
              current.current?.abort();
              mira.stop();
              update([]);
              wait("");
              set("");
            }}
          >
            <Trash2 size={17} />
          </button>
          <button
            aria-label="Minimise Mira"
            onClick={() => ref.current?.close()}
          >
            <Minus size={20} />
          </button>
        </header>
        <div className="miraLayout">
          <div className="miraLog" ref={log} role="log">
            <small>{role}</small>
            <h3>What can I help with?</h3>
            <p>
              Your study topic is <b>{topic}</b>.
            </p>
            {turns.map(({ question, answer }, i) => (
              <div key={i}>
                <p className="mine">{question}</p>
                <p>{answer}</p>
                <button
                  className="suggest"
                  onClick={() => mira.play(answer, String(i))}
                >
                  {mira.playing === String(i) ? "Stop voice" : "Read aloud"}
                </button>
              </div>
            ))}
            {pending && (
              <>
                <p className="mine">{pending}</p>
                <p className="miraThinking" role="status">Thinking…</p>
              </>
            )}
            {ai &&
              !pending &&
              [
                "Explain this topic with an example", "Explain it another way using an everyday analogy",
                "Suggest a small project",
                page === "Mock interview"
                  ? "How can I improve my interview answer?"
                  : "What should I practise next?",
              ].map((q) => (
                <button
                  className="suggest"
                  key={q}
                  onClick={() => {
                    set(q);
                    box.current?.focus();
                  }}
                >
                  {q}
                </button>
              ))}
          </div>
          {mira.notice && <small role="status">{mira.notice}</small>}
          <label className="autoRead">
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => {
                read(e.target.checked);
                mira.stop();
              }}
            />
            Read replies aloud
          </label>
          <nav aria-label="Mira shortcuts">
            {(
              [
                ["Roadmap", 1, Map],
                ["Lessons", 2, Library],
                ["Interview", 5, Mic],
              ] as const
            ).map(([label, n, Icon]) => (
              <button
                key={n}
                onClick={() => {
                  ref.current?.close();
                  jump(n);
                }}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>
          {ai ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <div>
                <textarea
                  ref={box}
                  aria-label="Message Mira"
                  placeholder="Ask Mira…"
                  rows={2}
                  maxLength={2500}
                  disabled={!!pending}
                  value={draft}
                  onChange={(e) => {
                    mira.stop();
                    set(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button
                  aria-label="Send to Mira"
                  disabled={!!pending || !draft.trim()}
                >
                  <ArrowUp size={18} />
                </button>
              </div>
              <small>
                Mira uses your message, last three exchanges, career, topic,
                page and progress to reply. Leave out personal details.
              </small>
            </form>
          ) : (
            <p>AI chat is offline. You can still use the shortcuts.</p>
          )}
        </div>
      </dialog>
    </>
  );
}
