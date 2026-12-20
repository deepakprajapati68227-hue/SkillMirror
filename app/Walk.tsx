import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Bot, Volume2, VolumeX } from "lucide-react";
import { usePrompt } from "./miraVoice";

const Guide = dynamic(() => import("./Guide"), { ssr: false });
export const tourSteps = [
  {
    title: "Welcome",
    target: ".top .brand",
    say: "I'm Mira. I'll show you how to find your next lesson and get help.",
  },
  {
    title: "Your menu",
    target: ".top button",
    say: "Open these three lines to find all your tools.",
  },
  {
    title: "Careers",
    group: "Careers",
    say: "Discover careers with a short interview, or explore a role you already have in mind.",
  },
  {
    title: "Learning",
    group: "Learning",
    say: "Open My day for your next task. Lessons has videos and guides. Check your roadmap, revision and progress here too.",
  },
  {
    title: "Practice",
    group: "Practice",
    say: "Pick a topic for a quiz, try a skill check, or practise a mock interview.",
  },
  {
    title: "Applications",
    group: "Applications",
    say: "Compare a job with your skills in Job Fit, track openings there, or review your resume separately.",
  },
  {
    title: "Your profile",
    target: ".drawer button[data-profile]",
    say: "Check your college and career goal here. You can also replay this tour from the menu.",
  },
  {
    title: "Ask Mira",
    target: ".miraLaunch",
    say: "Whenever you need help, tap Ask Mira. I'll be right here.",
  },
];

export function Tutorial({
  isDemo,
  close,
}: {
  isDemo: boolean;
  close: () => void;
}) {
  const [index, step] = useState(0);
  const [leaving, leave] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const active = tourSteps[index];
  const last = index === tourSteps.length - 1;
  const text =
    (index === 0 ? (isDemo ? "Welcome to Asha’s demo! " : "Welcome! ") : "") +
    active.say;
  const voice = usePrompt(leaving ? "" : text, "tutorial");
  useEffect(() => {
    const modal = ref.current!;
    const drawer = document.querySelector<HTMLDialogElement>("dialog.drawer")!;
    const overflow = document.body.style.overflow;
    const previousScroll = window.scrollY;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      modal.close();
      drawer.close();
      document.body.style.overflow = overflow;
      window.scrollTo({ top: previousScroll, behavior: "instant" });
    };
  }, []);
  useEffect(() => {
    const modal = ref.current!;
    const drawer = document.querySelector<HTMLDialogElement>("dialog.drawer")!;
    if (index >= 2 && !last) {
      if (!drawer.open) drawer.show();
    } else drawer.close();
    const group = active.group;
    const target =
      document.querySelector<HTMLElement>(
        group ? '[aria-controls="group-' + group + '"]' : active.target!,
      ) ?? document.querySelector<HTMLElement>(".top button")!;
    const expanded = drawer.querySelector<HTMLButtonElement>(
      '[aria-expanded="true"]',
    );
    if (group && expanded !== target) target.click();
    if (!group && expanded) expanded.click();
    function place() {
      if (drawer.open)
        drawer.scrollTop = Math.max(
          0,
          drawer.scrollTop + target.getBoundingClientRect().top - 92,
        );
      const rect = (
        group ? target.parentElement! : target
      ).getBoundingClientRect();
      const narrow = innerWidth < 820;
      const bubble = modal.querySelector<HTMLElement>(".speechCloud")!;
      const x = leaving
        ? rect.left + rect.width / 2 - 51
        : last
          ? rect.right - 114
          : narrow
            ? innerWidth - 119
            : rect.right + 14;
      const y = leaving
        ? rect.top + rect.height / 2 - 51
        : last
          ? rect.top - 111
          : Math.min(innerHeight - 116, Math.max(12, rect.top - 23));
      const left = narrow
        ? (innerWidth - bubble.offsetWidth) / 2
        : last
          ? rect.right - bubble.offsetWidth - 118
          : Math.min(innerWidth - bubble.offsetWidth - 14, x + 112);
      const top = narrow
        ? last
          ? y - bubble.offsetHeight - 8
          : Math.max(y + 98, innerHeight - bubble.offsetHeight - 24)
        : last
          ? rect.top - bubble.offsetHeight - 8
          : y;
      const px = (v: number) => Math.round(v) + "px";
      Object.assign(bubble.style, {
        left: px(Math.max(8, left)),
        top: px(
          Math.max(8, Math.min(innerHeight - bubble.offsetHeight - 12, top)),
        ),
      });
      const spot = modal.querySelector<HTMLElement>(".tourSpot")!;
      Object.assign(spot.style, {
        left: px(rect.left - 3),
        top: px(rect.top - 3),
        width: px(rect.width + 6),
        height: px(rect.height + 6),
      });
      modal.style.setProperty("--mx", px(x));
      modal.style.setProperty("--my", px(y));
    }
    const frame = requestAnimationFrame(place);
    const resize = new ResizeObserver(place);
    resize.observe(group ? target.parentElement! : target);
    resize.observe(modal.querySelector(".speechCloud")!);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [index, leaving]);
  useEffect(() => {
    if (!leaving) return;
    const id = setTimeout(
      close,
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 550,
    );
    return () => clearTimeout(id);
  }, [leaving]);
  return (
    <dialog
      className="walkthrough miraTour"
      data-leaving={leaving}
      ref={ref}
      aria-labelledby="tourTitle"
      onCancel={close}
    >
      <div className="tourSpot" />
      <div className="floatingMira" aria-hidden>
        <Bot size={64} />
        <Guide talk={!!voice.playing} follow />
      </div>
      <div className="speechCloud">
        <div className="line">
          <button onClick={close}>Skip tour</button>
          <button
            aria-label={voice.auto ? "Mute Mira" : "Read aloud"}
            onClick={() => voice.toggle(!voice.auto)}
          >
            {voice.auto ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
        <div aria-live="polite">
          <h2 id="tourTitle">{active.title}</h2>
          <p>{text}</p>
        </div>
        <div className="line">
          <button disabled={!index} onClick={() => step(index - 1)}>
            Back
          </button>
          <small>
            {index + 1} / {tourSteps.length}
          </small>
          <button
            className="primary"
            disabled={leaving}
            onClick={() => (last ? leave(true) : step(index + 1))}
          >
            {last ? "Finish tour" : "Next"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
