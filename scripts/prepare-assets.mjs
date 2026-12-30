import { createHash } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const MODEL_SHA256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff";
const root = new URL("../", import.meta.url);
const model = new URL("public/models/face_landmarker.task", root);

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function hasModel() {
  return digest(await readFile(model).catch(() => "")) === MODEL_SHA256;
}

await mkdir(new URL("public/wasm/", root), { recursive: true });
await mkdir(new URL("public/models/", root), { recursive: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  await cp(new URL(`node_modules/@mediapipe/tasks-vision/wasm/${file}`, root), new URL(`public/wasm/${file}`, root));
}
for (const file of ["LICENSE", "NOTICE"]) {
  await cp(new URL(`node_modules/@mediapipe/tasks-vision/${file}`, root), new URL(`public/licenses/mediapipe-${file}.txt`, root));
}

if (!(await hasModel())) {
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error(`Model download failed: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (digest(bytes) !== MODEL_SHA256) throw new Error(`Model hash differs: ${digest(bytes)}`);
  await writeFile(model, bytes);
}
