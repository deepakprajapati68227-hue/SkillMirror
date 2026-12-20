import { useMiraVoice, useReadPreference } from "./miraVoice";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Camera, CameraOff, Volume2, Square } from "lucide-react";
import { asset } from "./showcase";
import { Nia } from "./Nia";
const Guide = dynamic(() => import("./Guide"), { ssr: false });

export function CameraPreview() {
  const video = useRef<HTMLVideoElement>(null),
    active = useRef<MediaStream | null>(null),
    request = useRef(0);
  const [status, change] = useState<"off" | "pending" | "on" | "error">("off");
  function release() {
    request.current++;
    active.current?.getTracks().forEach((t) => t.stop());
    active.current = null;
    if (video.current) video.current.srcObject = null;
  }
  function stop() {
    release();
    change("off");
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      release();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  async function start() {
    const id = ++request.current;
    change("pending");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 } },
        audio: false,
      });
      if (id !== request.current || !video.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      active.current = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (request.current === id) stop();
      };
      video.current.srcObject = stream;
      await video.current.play();
      if (request.current === id) change("on");
    } catch {
      if (id === request.current) {
        release();
        change("error");
      }
    }
  }
  const enabled = status === "on" || status === "pending";
  return (
    <div className="cameraBox">
      <video
        ref={video}
        muted
        playsInline
        autoPlay
        hidden={status !== "on"}
        aria-label="Your camera preview"
      />
      <button type="button" onClick={enabled ? stop : start}>
        {enabled ? <CameraOff size={17} /> : <Camera size={17} />}
        {status === "pending"
          ? "Cancel camera request"
          : enabled
            ? "Turn camera off"
            : "Turn camera on"}
      </button>
      <small role="status">
        {status === "error"
          ? "Camera unavailable. Check browser permissions or continue without it."
          : "Only you see the preview. Nothing is recorded or uploaded."}
      </small>
    </div>
  );
}
export function Interviewer({
  question,
  mic,
  typing,
  finished,
}: {
  question: string;
  mic: boolean;
  typing?: boolean;
  finished: boolean;
}) {
  const [person, set] = useState("Nia"),
    [talk, speak] = useState(false),
    [error, warn] = useState("");
  const [auto, read] = useReadPreference("interview");
  const mira = useMiraVoice(question);
  const speaking = person === "Mira" ? !!mira.playing : talk;
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const [cloud, enable] = useReadPreference("groqVoice");
  const voice = useRef<AnalyserNode | "browser" | null>(null);
  const job = useRef<AbortController | null>(null);
  function stop() {
    mira.stop();
    job.current?.abort();
    job.current = null;
    voice.current = null;
    if (current.current) {
      current.current = null;
      voice.current = null;
      window.speechSynthesis?.cancel();
    }
    speak(false);
  }
  async function ask() {
    stop();
    warn("");
    if (person === "Mira") {
      mira.play(question);
      return;
    }
    if (cloud) {
      const controller = (job.current = new AbortController());
      const signal = controller.signal;
      speak(true);
      let ctx: AudioContext | undefined;
      try {
        ctx = new AudioContext();
        const context = ctx;
        signal.addEventListener(
          "abort",
          () => {
            void context.close();
          },
          { once: true },
        );
        if (
          context.state === "suspended" &&
          !navigator.userActivation?.hasBeenActive
        ) {
          stop();
          warn("Click Hear question to enable audio.");
          return;
        }
        await context.resume();
        let rest = question.trim();
        while (rest && !signal.aborted) {
          let cut =
            rest.length <= 200 ? rest.length : rest.lastIndexOf(" ", 200);
          if (cut < 1) cut = 200;
          const part = rest.slice(0, cut);
          rest = rest.slice(cut).trim();
          const response = await fetch(asset("api/speech"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: part }),
            signal,
          });
          if (!response.ok) throw Error();
          const buffer = await context.decodeAudioData(
            await response.arrayBuffer(),
          );
          if (signal.aborted) return;
          const source = context.createBufferSource();
          source.buffer = buffer;
          const meter = context.createAnalyser();
          meter.fftSize = 512;
          source.connect(meter).connect(context.destination);
          voice.current = meter;
          await new Promise<void>((done) => {
            source.onended = () => done();
            signal.addEventListener("abort", () => done(), { once: true });
            source.start();
          });
        }
        if (!signal.aborted) stop();
        return;
      } catch {
        if (signal.aborted) return;
        stop();
        warn("Online voice unavailable. Using browser speech.");
      }
    }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      warn("Voice unavailable. Read the question on screen.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(question);
    const localVoice =
      window.speechSynthesis
        .getVoices()
        .find((v) => v.localService && v.lang === "en-IN") ||
      window.speechSynthesis
        .getVoices()
        .find((v) => v.localService && v.lang.startsWith("en"));
    if (localVoice) utterance.voice = localVoice;
    utterance.rate = 0.96;
    current.current = utterance;
    voice.current = "browser";
    utterance.onend = () => {
      if (current.current === utterance) {
        current.current = null;
        voice.current = null;
        speak(false);
      }
    };
    utterance.onerror = () => {
      if (current.current === utterance) {
        current.current = null;
        voice.current = null;
        speak(false);
        warn("Couldn’t play audio. Read the question on screen.");
      }
    };
    speak(true);
    window.speechSynthesis.speak(utterance);
  }
  useEffect(() => {
    stop();
    if (auto && !mic && !finished) ask();
    return stop;
  }, [question, auto, finished, cloud, person]);
  useEffect(() => {
    if (mic || typing) stop();
  }, [mic, typing]);
  return (
    <section className="interviewer">
      {person !== "Text" && (
        <div className="face" data-speaking={speaking}>
          {person === "Nia" ? (
            <div className="portrait">
              <Nia voice={voice} />
            </div>
          ) : (
            <Guide talk={speaking} />
          )}
          <span>
            {person} ·{" "}
            {speaking
              ? "Speaking"
              : person === "Nia"
                ? "AI interviewer"
                : "3D guide"}
            {speaking && (
              <i aria-hidden>
                <b />
                <b />
                <b />
              </i>
            )}
          </span>
        </div>
      )}
      {!finished && (
        <>
          <label>
            Interviewer
            <select
              value={person}
              onChange={(e) => {
                stop();
                warn("");
                set(e.target.value);
                if (e.target.value === "Text") read(false);
              }}
            >
              <option value="Nia">Nia · 3D interviewer</option>
              <option value="Mira">Mira · 3D guide</option>
              <option value="Text">Text only</option>
            </select>
          </label>
          {person !== "Text" && (
            <>
              <button
                type="button"
                className="primary"
                disabled={mic}
                onClick={speaking ? stop : ask}
              >
                {speaking ? <Square size={16} /> : <Volume2 size={18} />}
                {speaking ? "Stop voice" : "Hear question"}
              </button>
              {person === "Mira" ? (
                <small role="status">
                  {mira.notice || "Mira uses a local browser voice."}
                </small>
              ) : (
                <>
                  <label className="autoRead">
                    <input
                      type="checkbox"
                      checked={cloud}
                      onChange={(e) => enable(e.target.checked)}
                    />
                    Natural voice
                  </label>
                  <small>
                    {cloud
                      ? "Questions are read using an online voice. Browser speech is the backup."
                      : "Using browser speech."}
                  </small>
                </>
              )}
              <label className="autoRead">
                <input
                  type="checkbox"
                  checked={auto}
                  disabled={mic}
                  onChange={(e) => read(e.target.checked)}
                />
                Read each question aloud
              </label>
              {error && <small role="status">{error}</small>}
            </>
          )}
          <CameraPreview />
        </>
      )}
    </section>
  );
}
