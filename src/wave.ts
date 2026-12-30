import type { SessionView } from "./session";

const ANALYSIS_RATE = 30;
const SHOWN_SECONDS = 5;
const DELAY_SECONDS = 1.2;
const LINE_WIDTH = 2;

export function drawWave(canvas: HTMLCanvasElement, view: SessionView | null, now: number): void {
  const scale = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  if (view?.state !== "reading") return;

  const { wave, waveEnd } = view;
  const end = wave.length - 1 + (now - DELAY_SECONDS - waveEnd) * ANALYSIS_RATE;
  const start = end - SHOWN_SECONDS * ANALYSIS_RATE;
  const first = Math.max(0, Math.ceil(start));
  const shown = wave.subarray(first, Math.min(wave.length, Math.floor(end) + 1));
  const peak = shown.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);
  if (!peak) return;

  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  context.strokeStyle = getComputedStyle(canvas).color;
  context.lineWidth = LINE_WIDTH;
  context.beginPath();
  shown.forEach((value, i) => {
    context.lineTo(((first + i - start) / (end - start)) * width, height / 2 - (value / peak) * (height / 2 - LINE_WIDTH));
  });
  context.stroke();
}
