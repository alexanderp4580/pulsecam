import type { Color, ColorSample } from "../src/signal/types";

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(random: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

interface SkinOptions {
  bpm: number;
  seconds: number;
  fps?: number;
  pulse?: number;
  noise?: number;
  lightDrift?: number;
  lightFlickerBpm?: number;
  jitter?: number;
  seed?: number;
  regionPulse?: number[];
  regionDelay?: number[];
}

const SKIN = { r: 180, g: 130, b: 110 };
const PULSE_STRENGTH = { r: 0.33, g: 0.77, b: 0.53 };

export function skinSamples(options: SkinOptions): ColorSample[] {
  const { bpm, seconds, fps = 30, pulse = 0.01, noise = 0.001, lightDrift = 0, lightFlickerBpm = 0, jitter = 0, seed = 1 } = options;
  const { regionPulse = [1, 1, 1], regionDelay = [0, 0, 0] } = options;
  const random = seededRandom(seed);
  const samples: ColorSample[] = [];
  for (let i = 0; i < seconds * fps; i++) {
    const time = (i + jitter * (random() - 0.5)) / fps;
    const flicker = lightFlickerBpm ? 0.03 * Math.sin(2 * Math.PI * (lightFlickerBpm / 60) * time) : 0;
    const light = 1 + lightDrift * Math.sin(2 * Math.PI * 0.08 * time) + flicker;
    const regions = regionPulse.map((share, region): Color => {
      const phase = 2 * Math.PI * (bpm / 60) * (time - regionDelay[region]);
      const beat = share * pulse * (Math.sin(phase) + 0.3 * Math.sin(2 * phase + 0.6));
      const channel = (name: keyof Color) => SKIN[name] * light * (1 + PULSE_STRENGTH[name] * beat + noise * gaussian(random));
      return { r: channel("r"), g: channel("g"), b: channel("b") };
    });
    samples.push({ time, regions });
  }
  return samples;
}
