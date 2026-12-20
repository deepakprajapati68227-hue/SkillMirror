import { useEffect, useRef, type RefObject } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { asset } from "./showcase";
export default function Avatar({
  voice,
  ready,
}: {
  voice: RefObject<AnalyserNode | "browser" | null>;
  ready: (v: boolean) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      ready(false);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(29, 1, 0.01, 10);
    const light = new T.DirectionalLight(0xfff5ed, 1.85);
    light.position.set(2, 3, 4);
    const rim = new T.DirectionalLight(0xc4eaff, 2);
    rim.position.set(-3, 2, -2);
    scene.add(new T.HemisphereLight(0xfffaf4, 0xe3eeff, 1.4), light, rim);
    let gone = false,
      frame = 0,
      model: T.Group | undefined;
    function dispose(group: T.Group) {
      group.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          for (const m of [obj.material].flat()) {
            for (const val of Object.values(m))
              if (val instanceof T.Texture) val.dispose();
            m.dispose();
          }
          if (obj instanceof T.SkinnedMesh) obj.skeleton.dispose();
        }
      });
    }
    const lost = () => {
      cancelAnimationFrame(frame);
      ready(false);
    };
    canvas.addEventListener("webglcontextlost", lost);
    const size = new ResizeObserver(() => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    size.observe(canvas);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    new GLTFLoader()
      .loadAsync(asset("nia-studio.glb"))
      .then(({ scene: group }) => {
        if (gone) return dispose(group);
        model = group;
        scene.add(group);
        group.updateMatrixWorld(true);
        const head = group.getObjectByName("Head")!,
          eyes = group
            .getObjectByName("LeftEye")!
            .getWorldPosition(new T.Vector3());
        const rest = head.rotation.clone();
        camera.position.set(0, eyes.y, eyes.z + 0.965);
        camera.lookAt(0, eyes.y - 0.076, eyes.z);
        const faces: T.Mesh[] = [];
        group.traverse((o) => {
          if (o instanceof T.Mesh && o.morphTargetDictionary) faces.push(o);
        });
        const samples = new Uint8Array(512),
          freq = new Uint8Array(256);
        const gaze = ["LeftEye", "RightEye"]
          .map((n) => group.getObjectByName(n)!)
          .map((eye) => ({ eye, start: eye.rotation.clone() }));
        const neck = group.getObjectByName("Neck")!,
          base = neck.rotation.clone();
        let round = 0,
          wide = 0,
          fricative = 0;
        let last = 0,
          first = true;
        function paint(ms: number) {
          if (gone) return;
          frame = requestAnimationFrame(paint);
          if (
            document.hidden ||
            ms - last < (reduced.matches && !voice.current ? 500 : 33)
          )
            return;
          last = ms;
          const t = ms / 1000,
            a = voice.current;
          let volume = 0;
          round = 0.32;
          wide = 0.22;
          fricative = 0;
          if (a === "browser") volume = 0.32 + 0.26 * Math.sin(t * 18);
          else if (a) {
            a.getByteTimeDomainData(samples);
            a.getByteFrequencyData(freq);
            const band = (lo: number, hi: number) => {
              const unit = a.context.sampleRate / a.fftSize;
              let peak = 0;
              for (
                let k = Math.ceil(lo / unit);
                k <= Math.floor(hi / unit) && k < freq.length;
                k++
              )
                peak = Math.max(peak, freq[k]);
              return peak;
            };
            const low = band(220, 900),
              mid = band(1200, 2800),
              high = band(3700, 8000);
            round = T.MathUtils.clamp((low - mid) / 75, 0, 1);
            wide = T.MathUtils.clamp((mid - low + 30) / 55, 0, 1);
            fricative =
              T.MathUtils.clamp((high - low + 20) / 55, 0, 1) *
              Math.min(1, high / 120);
            let energy = 0;
            for (const v of samples) energy += (v - 128) ** 2;
            volume = Math.min(0.93, Math.sqrt(energy / samples.length) * 0.075);
          }
          const blink = reduced.matches
            ? 0
            : Math.max(0, 1 - Math.abs((t % 4.31) - 3.8) * 10);
          const smile =
            0.15 + 0.07 * Math.cos(t * 1.9) * (reduced.matches ? 0 : 1);
          const vowel = volume * (1 - fricative);
          const weights: Record<string, number> = {
            eyeBlinkLeft: blink,
            eyeBlinkRight: blink,
            mouthSmileLeft: smile,
            mouthSmileRight: smile,
            eyeSquintLeft: smile * 0.32,
            eyeSquintRight: smile * 0.32,
            browInnerUp: 0.08 + volume * 0.17,
            viseme_aa: vowel * (0.68 - 0.32 * round - 0.23 * wide),
            viseme_O: vowel * round * 0.46,
            viseme_U: vowel * round * 0.16,
            viseme_E: vowel * wide * 0.39,
            viseme_I: vowel * wide * 0.16,
            viseme_SS: fricative * 0.36,
            viseme_FF: fricative * 0.18,
          };
          for (const face of faces)
            for (const [key, i] of Object.entries(
              face.morphTargetDictionary!,
            )) {
              const arr = face.morphTargetInfluences!;
              arr[i] +=
                ((weights[key] || 0) - arr[i]) *
                (key.startsWith("eye") ? 1 : 0.58);
            }
          if (!reduced.matches) {
            const nod = Math.max(0, 1 - Math.abs((t % 7.6) - 5.4) * 2);
            neck.rotation.x = base.x + 0.052 * nod + 0.009 * Math.cos(t * 1.8);
            head.rotation.y = rest.y + 0.035 * Math.sin(t * 0.83);
            head.rotation.z = rest.z + 0.021 * Math.cos(t * 0.7);
            for (const { eye, start } of gaze) {
              eye.rotation.y =
                start.y -
                0.027 * Math.sin(t * 0.83) +
                0.015 * Math.sin(t * 2.5);
              eye.rotation.x = start.x - 0.035 * nod;
            }
            head.rotation.x =
              rest.x + 0.018 * Math.cos(t * 1.6) + volume * 0.048;
          }
          renderer.render(scene, camera);
          if (first) {
            first = false;
            ready(true);
          }
        }
        frame = requestAnimationFrame(paint);
      })
      .catch(() => {
        if (!gone) lost();
      });
    return () => {
      gone = true;
      size.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(frame);
      if (model) dispose(model);
      renderer.dispose();
    };
  }, [ready, voice]);
  return <canvas ref={ref} aria-label="Nia, 3D interviewer" />;
}
