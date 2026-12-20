import fs from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import assert from "node:assert/strict";
global.self = global;
global.createImageBitmap = async () => ({ width: 1, height: 1 });
const b = fs.readFileSync("public/nia-studio.glb");
const g = (
  await new GLTFLoader().parseAsync(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
    "",
  )
).scene;
g.updateMatrixWorld(true);
for (const bone of ["Head", "Neck", "LeftEye", "RightEye"])
  assert.ok(g.getObjectByName(bone));
const face = g.getObjectByName("Human");
for (const name of [
  "eyeBlinkLeft",
  "eyeSquintRight",
  "viseme_E",
  "viseme_aa",
  "viseme_FF",
  "viseme_SS",
  "viseme_U",
])
  assert.ok(name in face.morphTargetDictionary);
assert.ok(new T.Box3().setFromObject(g).max.y > 1);
console.log("Interviewer GLB, pose and facial controls passed");
