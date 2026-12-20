import { useState, useEffect, useRef } from "react";
import { withoutLoops } from "./transcript";
export function Recorder({
  busy,
  remaining,
  lock,
  append,
}: {
  busy: boolean;
  remaining: number;
  lock: (b: boolean) => void;
  append: (v: string) => void;
}) {
  const [state, set] = useState(""),
    [notice, show] = useState("");
  const [draft, review] = useState(""),
    [original, save] = useState("");
  const wave = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ stop: () => void; cancel: () => void } | null>(null);
  useEffect(() => {
    function hide() {
      if (document.hidden && active.current) {
        active.current.cancel();
        set("");
        lock(false);
        show("Recording cancelled when you left this tab.");
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      active.current?.cancel();
    };
  }, [lock]);
  async function start() {
    if (active.current) return;
    let stream: MediaStream | undefined,
      rec: MediaRecorder | undefined,
      timer: number | undefined;
    let ctx: AudioContext | undefined,
      frame = 0;
    const controller = new AbortController();
    function release() {
      cancelAnimationFrame(frame);
      void ctx?.close();
      ctx = undefined;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    }
    function cancel() {
      controller.abort();
      release();
      active.current = null;
    }
    function finish(error = "") {
      cancel();
      lock(false);
      set("");
      show(error);
    }
    active.current = {
      stop: () => {
        if (rec?.state === "recording") {
          set("Transcribing…");
          clearTimeout(timer);
          rec.stop();
        }
      },
      cancel,
    };
    show("");
    lock(true);
    set("Requesting permission…");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (controller.signal.aborted) return release();
      const mimeType = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      if (!mimeType) throw Error();
      rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onerror = () => {
        if (!controller.signal.aborted) finish("Recording failed. Try typing.");
      };
      rec.onstop = async () => {
        release();
        if (controller.signal.aborted) return;
        set("Transcribing…");
        try {
          const body = new Blob(parts, { type: mimeType });
          const r = await fetch(
            (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/transcribe",
            { method: "POST", body, signal: controller.signal },
          );
          if (!r.ok) throw Error();
          const { text } = await r.json();
          if (!text) throw Error();
          if (!controller.signal.aborted) {
            save(text);
            review(withoutLoops(text));
            cancel();
            set("Review");
            show("");
          }
        } catch {
          if (!controller.signal.aborted)
            finish("No transcript available. Try browser dictation or type.");
        }
      };
      rec.start();
      try {
        ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(256);
        function draw() {
          const c = wave.current?.getContext("2d");
          if (c) {
            analyser.getByteTimeDomainData(data);
            c.clearRect(0, 0, 256, 40);
            c.beginPath();
            c.strokeStyle = "#116b58";
            c.lineWidth = 2;
            data.forEach((v, i) => c.lineTo(i, 20 + (v - 128) * 0.6));
            c.stroke();
          }
          frame = requestAnimationFrame(draw);
        }
        draw();
      } catch {
        /* Recording still works without a waveform. */
      }
      set("Stop & transcribe");
      timer = window.setTimeout(() => rec?.stop(), 90000);
    } catch {
      if (!controller.signal.aborted)
        finish("Check microphone access or try browser dictation.");
    }
  }
  return (
    <div className="recordBox">
      {state === "Stop & transcribe" && (
        <>
          <strong role="status">Recording</strong>
          <canvas ref={wave} width={256} height={40} aria-hidden />
        </>
      )}
      {state === "Review" ? (
        <div className="reviewVoice">
          <label>
            Review transcript
            <textarea value={draft} onChange={(e) => review(e.target.value)} />
          </label>
          {original !== withoutLoops(original) && (
            <p>
              Repeated phrases detected.{" "}
              <button type="button" onClick={() => review(original)}>
                Restore original
              </button>
            </p>
          )}
          {draft.trim().length > remaining && (
            <p>Shorten the transcript to fit your answer.</p>
          )}
          <button
            type="button"
            className="primary"
            disabled={!draft.trim() || draft.trim().length > remaining}
            onClick={() => {
              append(draft.trim());
              lock(false);
              set("");
              save("");
              review("");
            }}
          >
            Add to answer
          </button>
          <button
            type="button"
            onClick={() => {
              save("");
              review("");
              start();
            }}
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            disabled={state ? state !== "Stop & transcribe" : busy}
            onClick={() => (state ? active.current?.stop() : start())}
          >
            {state || "Record answer"}
          </button>
        </>
      )}
      {state && (
        <button
          type="button"
          onClick={() => {
            active.current?.cancel();
            save("");
            review("");
            lock(false);
            set("");
          }}
        >
          Cancel
        </button>
      )}
      <small role="status">
        {state === "Review"
          ? "Your typed answer stays in place."
          : notice ||
            "Sends up to 90 seconds of audio for transcription when you stop or time runs out. Cancel to discard before sending."}
      </small>
    </div>
  );
}
export function Clock() {
  const [seconds, tick] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(
      () => tick(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, []);
  return (
    <span className="elapsed" role="timer">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} elapsed
    </span>
  );
}
