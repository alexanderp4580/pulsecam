import { mean } from "./statistics";

interface Biquad {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

function butterworth(kind: "lowpass" | "highpass", cutoff: number, rate: number): Biquad {
  const angle = (2 * Math.PI * cutoff) / rate;
  const cos = Math.cos(angle);
  const alpha = Math.sin(angle) / Math.SQRT2;
  const a0 = 1 + alpha;
  const edge = kind === "lowpass" ? 1 - cos : 1 + cos;
  return {
    b0: edge / 2 / a0,
    b1: (kind === "lowpass" ? edge : -edge) / a0,
    b2: edge / 2 / a0,
    a1: (-2 * cos) / a0,
    a2: (1 - alpha) / a0,
  };
}

function apply(filter: Biquad, input: Float64Array): Float64Array {
  const output = new Float64Array(input.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = filter.b0 * x + filter.b1 * x1 + filter.b2 * x2 - filter.a1 * y1 - filter.a2 * y2;
    output[i] = y;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
  }
  return output;
}

function applyBothWays(filter: Biquad, input: Float64Array): Float64Array {
  return apply(filter, apply(filter, input).reverse()).reverse();
}

export function bandpass(input: Float64Array, low: number, high: number, rate: number): Float64Array {
  const center = mean(input);
  const centered = input.map((value) => value - center);
  return applyBothWays(butterworth("lowpass", high, rate), applyBothWays(butterworth("highpass", low, rate), centered));
}
