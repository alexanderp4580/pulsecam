import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";

const [source, target, bpm, strength] = process.argv.slice(2);
const WIDTH = 640, HEIGHT = 480, FPS = 30, SECONDS = 30, MARGIN = 20;
const PULSE_STRENGTH = [0.33, 0.77, 0.53];
const NOISE_LEVEL = 3;
const wave = (frequency, time) => Math.sin(2 * Math.PI * frequency * time);

const filter = `scale=700:-1,crop=${WIDTH + MARGIN}:${HEIGHT + MARGIN}:20:0`;
const face = execFileSync("ffmpeg", ["-v", "error", "-i", source, "-vf", filter, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1e8 });
const noise = Float32Array.from({ length: 1 << 20 }, () => NOISE_LEVEL * Math.sqrt(-2 * Math.log(1 - Math.random())) * wave(1, Math.random()));

const writer = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${WIDTH}x${HEIGHT}`, "-r", `${FPS}`, "-i", "-", "-c:v", "mjpeg", "-q:v", "2", "-pix_fmt", "yuvj420p", target], { stdio: ["pipe", "inherit", "inherit"] });
for (let i = 0; i < FPS * SECONDS; i++) {
  const time = i / FPS;
  const light = 0.75 * (1 + 0.02 * wave(0.1, time));
  const gains = PULSE_STRENGTH.map((part) => light * (1 + part * Number(strength) * wave(Number(bpm) / 60, time)));
  const left = Math.round(MARGIN / 2 + 4 * wave(0.2, time));
  const top = Math.round(MARGIN / 2 + 3 * wave(0.3, time));
  const frame = new Uint8ClampedArray(WIDTH * HEIGHT * 3);
  let n = Math.floor(Math.random() * noise.length);
  for (let y = 0, out = 0; y < HEIGHT; y++) {
    let from = ((y + top) * (WIDTH + MARGIN) + left) * 3;
    for (let x = 0; x < WIDTH * 3; x++) frame[out++] = face[from++] * gains[x % 3] + noise[n++ & (noise.length - 1)];
  }
  if (!writer.stdin.write(Buffer.from(frame.buffer))) await once(writer.stdin, "drain");
}
writer.stdin.end();
const [code] = await once(writer, "close");
process.exit(code);
