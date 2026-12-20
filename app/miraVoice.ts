import { useEffect, useRef, useState } from "react";

export function chooseMiraVoice(voices: SpeechSynthesisVoice[]) {
  const local = voices.filter(
    (v) => v.localService && /^en([-_]|$)/i.test(v.lang),
  );
  const feminine = local.filter((v) =>
    /\b(female|woman|zira|heera|neerja|samantha|victoria|karen|moira|tessa|veena|susan|hazel|aria|jenny|libby|serena|allison|ava|siri female|fiona|sara|joanna|emma|sonia|natasha|catherine|shelley|sandy|grandma)\b/i.test(
      v.name,
    ),
  );
  return (
    feminine.find((v) => /^en[-_]IN$/i.test(v.lang)) ||
    feminine[0] ||
    local.find(
      (v) =>
        !/\b(male|david|mark|ravi|george|daniel|alex|fred)\b/i.test(v.name),
    )
  );
}

export function useReadPreference(key: string) {
  const [enabled, set] = useState(false);
  useEffect(() => {
    try {
      set(localStorage.getItem("read." + key) !== "off");
    } catch {
      set(true);
    }
  }, [key]);
  return [
    enabled,
    (value: boolean) => {
      set(value);
      try {
        localStorage.setItem("read." + key, value ? "on" : "off");
      } catch {}
    },
  ] as const;
}
export function usePrompt(text: string, key: string) {
  const voice = useMiraVoice(text);
  const [auto, toggle] = useReadPreference(key);
  useEffect(() => {
    if (!auto || !text) {
      voice.stop();
      return;
    }
    const synth = window.speechSynthesis;
    let called = false;
    function start() {
      if (!called) {
        called = true;
        voice.play(text);
      }
    }
    if (synth?.getVoices().length) start();
    else synth?.addEventListener?.("voiceschanged", start);
    const timer = setTimeout(start, 1300);
    return () => {
      clearTimeout(timer);
      synth?.removeEventListener?.("voiceschanged", start);
      voice.stop();
    };
  }, [auto, text]);
  return { ...voice, auto, toggle };
}
let interrupt: (() => void) | undefined;
export function useMiraVoice(key: string | number) {
  const ref = useRef<SpeechSynthesisUtterance | null>(null);
  const [playing, set] = useState(""),
    [notice, warn] = useState("");
  function stop() {
    if (ref.current) {
      ref.current = null;
      interrupt = undefined;
      window.speechSynthesis?.cancel();
    }
    set("");
  }
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    warn("");
    return stop;
  }, [key]);
  function play(text: string, id = "mira") {
    if (ref.current && playing === id) {
      stop();
      return;
    }
    interrupt?.();
    const synth = window.speechSynthesis;
    const voice = synth && chooseMiraVoice(synth.getVoices());
    if (!voice || !window.SpeechSynthesisUtterance) {
      warn(
        "No suitable local voice is ready. Try again or install an English female voice on your device.",
      );
      return;
    }
    warn("");
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.pitch = 1.35;
    line.rate = 0.98;
    line.onend = () => {
      if (ref.current === line) {
        ref.current = null;
        interrupt = undefined;
        set("");
      }
    };
    line.onerror = () => {
      if (ref.current === line) {
        stop();
        warn("Browser speech unavailable. Try again.");
      }
    };
    ref.current = line;
    interrupt = stop;
    set(id);
    synth.speak(line);
  }
  return { playing, notice, play, stop };
}
