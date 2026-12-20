import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export default function Guide({
  talk,
  follow = false,
}: {
  talk: boolean;
  follow?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    speaking = useRef(talk);
  const [off, set] = useState(false);
  useEffect(() => {
    speaking.current = talk;
  }, [talk]);
  useEffect(() => {
    const c = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: c,
        alpha: true,
        antialias: true,
      });
    } catch {
      set(true);
      return;
    }
    renderer.setSize(512, 512, false);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(33, 1, 0.1, 40);
    camera.position.set(0, 0.05, 6.6);
    const body = new T.Group(),
      head = new T.Group();
    scene.add(body, head);
    const white = 0xfaf8e7,
      dark = 0x103039,
      green = 0x127663;
    function shape(
      parent: T.Group,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r = 0,
    ) {
      const mesh = new T.Mesh(
        r
          ? new RoundedBoxGeometry(w, h, d, 5, r)
          : new T.SphereGeometry(1, 20, 14),
        new T.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.09 }),
      );
      if (!r) mesh.scale.set(w, h, d);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }
    shape(head, white, 0, 0, 0, 2.28, 1.65, 1.48, 0.55);
    shape(head, dark, 0, 0, 0.4, 2.04, 1.32, 0.91, 0.45);
    const eyes = [];
    for (const s of [-1, 1]) {
      shape(head, green, s * 1.12, -0.04, 0, 0.18, 0.36, 0.35);
      const eye = shape(head, 0x91ffdb, s * 0.4, 0.04, 0.86, 0.1, 0.19, 0.05);
      eye.material.emissive.setHex(0x65eac6);
      eyes.push(eye);
      shape(body, white, s * 0.9, -1.26, 0, 0.245, 0.53, 0.37).rotation.z =
        s * 0.28;
    }
    const mouth = shape(head, 0x8debc9, 0, -0.25, 0.86, 0.14, 0.03, 0.03);
    shape(head, green, 0, 0.94, 0, 0.035, 0.23, 0.04);
    shape(head, 0xff973f, 0, 1.15, 0, 0.135, 0.135, 0.135);
    shape(body, dark, 0, -0.54, 0, 0.36, 0.27, 0.35);
    shape(body, green, 0, -1.29, 0, 0.82, 0.81, 0.55);
    shape(body, white, 0, -1.4, 0.18, 0.78, 0.71, 0.47);
    shape(body, green, 0, -1.18, 0.65, 0.13, 0.13, 0.035);
    scene.add(new T.HemisphereLight(0xffffff, 0xb8d5ca, 2));
    const sun = new T.DirectionalLight(0xfff3df, 2.6);
    sun.position.set(-3, 5, 4);
    scene.add(sun);
    const smile = new T.Mesh(
      new T.TorusGeometry(0.145, 0.023, 10, 32, Math.PI),
      mouth.material,
    );
    smile.position.set(0, -0.207, 0.865);
    smile.rotation.z = Math.PI;
    head.add(smile);
    let targetX = 0,
      targetY = 0,
      x = 0,
      y = 0,
      happy = false;
    function point(e: PointerEvent) {
      const r = c.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height / 2;
      targetX = Math.tanh(dx / 240);
      targetY = Math.tanh(dy / 210);
      happy = Math.abs(dx) < r.width * 0.4 && Math.abs(dy) < r.height * 0.43;
    }
    function reset() {
      targetX = targetY = 0;
      happy = false;
    }
    function release(e: PointerEvent) {
      if (e.pointerType !== "mouse") reset();
    }
    const gl = renderer.getContext(),
      info = gl.getExtension("WEBGL_debug_renderer_info");
    const software =
      info &&
      /swiftshader|llvmpipe|software/i.test(
        gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      );
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (follow && !reduced) {
      window.addEventListener("pointermove", point);
      window.addEventListener("pointerdown", point);
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", reset);
      document.documentElement.addEventListener("pointerleave", reset);
      window.addEventListener("blur", reset);
    }
    let frame = 0,
      last = -500;
    function draw(t: number) {
      if (t - last < (software ? 80 : 32)) {
        frame = requestAnimationFrame(draw);
        return;
      }
      last = t;
      let a = reduced ? 0 : t / 1000;
      head.position.y = 0.37 + 0.036 * Math.sin(a * 2);
      x += (targetX - x) * 0.17;
      y += (targetY - y) * 0.17;
      head.rotation.y = follow ? 0.42 * x : 0.19 + 0.15 * Math.sin(a * 1.2);
      head.rotation.x = y * 0.28;
      body.position.y = 0.013 * Math.sin(a * 2);
      eyes.forEach((eye, i) => {
        eye.position.x = (i ? 1 : -1) * 0.4 + 0.08 * x;
        eye.position.y = 0.04 - 0.06 * y;
      });
      smile.visible = happy && !speaking.current;
      mouth.visible = !smile.visible;
      head.rotation.z = 0.04 * Math.sin(a * 1.6);
      eyes.forEach((e) => (e.scale.y = a % 4 > 3.84 ? 0.018 : 0.19));
      mouth.scale.y = speaking.current ? 0.07 + 0.05 * Math.sin(24 * a) : 0.03;
      if (!document.hidden) renderer.render(scene, camera);
      if (!reduced) frame = requestAnimationFrame(draw);
    }
    draw(0);
    return () => {
      window.removeEventListener("pointermove", point);
      window.removeEventListener("pointerdown", point);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      cancelAnimationFrame(frame);
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [follow]);
  return off ? (
    <p>3D unavailable on this device</p>
  ) : (
    <canvas ref={canvas} aria-label="Mira, your 3D career guide" />
  );
}
