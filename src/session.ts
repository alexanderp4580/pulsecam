import { estimatePulse } from "./signal/estimate";
import { mean, median } from "./signal/statistics";
import type { Color, ColorSample } from "./signal/types";

export interface FacePosition {
  x: number;
  y: number;
  width: number;
}

export interface Frame {
  time: number;
  face: FacePosition | null;
  regions: Color[] | null;
}

export type SessionState = "no-face" | "moving" | "dark" | "bright" | "measuring" | "weak" | "reading";

export interface SessionView {
  state: SessionState;
  bpm: number | null;
  quality: number;
  secondsLeft: number;
  wave: Float64Array;
  waveEnd: number;
}

interface Reading {
  time: number;
  bpm: number;
  quality: number;
}

const FIRST_ESTIMATE_SECONDS = 12;
const WINDOW_SECONDS = 20;
const ESTIMATE_INTERVAL_SECONDS = 1;
const LONGEST_GAP_SECONDS = 0.5;
const MOTION_WINDOW_SECONDS = 1;
const MAX_MOTION = 0.2;
const DARK_LEVEL = 45;
const CLIPPED_LEVEL = 250;
const READINGS_TO_CONFIRM = 3;
const READING_MEMORY_SECONDS = 6;
const MAX_READING_SPREAD_BPM = 6;
const NO_WAVE = new Float64Array(0);

export class PulseSession {
  private samples: ColorSample[] = [];
  private positions: { time: number; face: FacePosition }[] = [];
  private readings: Reading[] = [];
  private problem: SessionState | null = "no-face";
  private lastFrame = -Infinity;
  private lastFace = -Infinity;
  private lastEstimate = -Infinity;
  private wave: Float64Array = NO_WAVE;

  add(frame: Frame): void {
    if (frame.time <= this.lastFrame) return;
    if (frame.time - this.lastFrame > LONGEST_GAP_SECONDS) this.restart();
    this.lastFrame = frame.time;

    if (!frame.face || !frame.regions) {
      if (frame.time - this.lastFace > LONGEST_GAP_SECONDS) this.stopFor("no-face");
      return;
    }
    this.lastFace = frame.time;

    const problem = this.findProblem(frame.time, frame.face, frame.regions);
    if (problem) {
      this.stopFor(problem);
      return;
    }
    this.problem = null;
    this.samples.push({ time: frame.time, regions: frame.regions });
    while (frame.time - this.samples[0].time > WINDOW_SECONDS) this.samples.shift();
    this.estimateWhenDue(frame.time);
  }

  view(): SessionView {
    const collected = this.samples.length ? this.lastFrame - this.samples[0].time : 0;
    const secondsLeft = Math.max(0, Math.ceil(FIRST_ESTIMATE_SECONDS + READINGS_TO_CONFIRM - 1 - collected));
    const common = { secondsLeft, wave: this.wave, waveEnd: this.lastEstimate };
    if (this.problem) return { ...common, state: this.problem, bpm: null, quality: 0 };

    const reading = this.confirmedReading();
    if (reading) return { ...common, state: "reading", ...reading };
    return { ...common, state: secondsLeft > 0 ? "measuring" : "weak", bpm: null, quality: 0 };
  }

  private findProblem(time: number, face: FacePosition, regions: Color[]): SessionState | null {
    this.positions.push({ time, face });
    while (time - this.positions[0].time > MOTION_WINDOW_SECONDS) this.positions.shift();
    const xs = this.positions.map((position) => position.face.x);
    const ys = this.positions.map((position) => position.face.y);
    const travel = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (travel > MAX_MOTION * face.width) return "moving";
    if (regions.some(({ r, g, b }) => Math.max(r, g, b) > CLIPPED_LEVEL)) return "bright";
    if (mean(regions.map(({ r, g, b }) => (r + g + b) / 3)) < DARK_LEVEL) return "dark";
    return null;
  }

  private estimateWhenDue(time: number): void {
    if (time - this.samples[0].time < FIRST_ESTIMATE_SECONDS) return;
    if (time - this.lastEstimate < ESTIMATE_INTERVAL_SECONDS) return;
    this.lastEstimate = time;
    const estimate = estimatePulse(this.samples);
    this.wave = estimate.wave;
    if (estimate.reliable) this.readings.push({ time, bpm: estimate.bpm, quality: estimate.quality });
    this.readings = this.readings.filter((reading) => time - reading.time < READING_MEMORY_SECONDS);
  }

  private confirmedReading(): { bpm: number; quality: number } | null {
    const recent = this.readings.slice(-READINGS_TO_CONFIRM);
    if (recent.length < READINGS_TO_CONFIRM) return null;
    const rates = recent.map((reading) => reading.bpm);
    if (Math.max(...rates) - Math.min(...rates) > MAX_READING_SPREAD_BPM) return null;
    return { bpm: median(rates), quality: median(recent.map((reading) => reading.quality)) };
  }

  private stopFor(problem: SessionState): void {
    const { positions } = this;
    this.restart();
    this.positions = positions;
    this.problem = problem;
  }

  private restart(): void {
    this.samples = [];
    this.positions = [];
    this.readings = [];
    this.lastEstimate = -Infinity;
    this.wave = NO_WAVE;
  }
}
