import type { ColorTrack } from "./resample";
import { mean, standardDeviation } from "./statistics";

const WINDOW_SECONDS = 1.6;

// POS: Wang et al., "Algorithmic Principles of Remote PPG", IEEE TBME 64(7), 2017.
export function pulseSignal(track: ColorTrack): Float64Array {
  const length = track.r.length;
  const size = Math.min(length, Math.round(WINDOW_SECONDS * track.rate));
  const signal = new Float64Array(length);
  const first = new Float64Array(size);
  const second = new Float64Array(size);
  const combined = new Float64Array(size);

  for (let start = 0; start + size <= length; start++) {
    const meanR = mean(track.r.subarray(start, start + size));
    const meanG = mean(track.g.subarray(start, start + size));
    const meanB = mean(track.b.subarray(start, start + size));
    for (let i = 0; i < size; i++) {
      const r = track.r[start + i] / meanR;
      const g = track.g[start + i] / meanG;
      const b = track.b[start + i] / meanB;
      first[i] = g - b;
      second[i] = g + b - 2 * r;
    }
    const spread = standardDeviation(second);
    const balance = spread > 0 ? standardDeviation(first) / spread : 0;
    for (let i = 0; i < size; i++) combined[i] = first[i] + balance * second[i];
    const center = mean(combined);
    for (let i = 0; i < size; i++) signal[start + i] += combined[i] - center;
  }
  return signal;
}
