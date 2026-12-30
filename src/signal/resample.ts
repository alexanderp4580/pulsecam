import type { ColorSample } from "./types";

export interface ColorTrack {
  rate: number;
  r: Float64Array;
  g: Float64Array;
  b: Float64Array;
}

export function resample(samples: ColorSample[], region: number, rate: number): ColorTrack {
  const start = samples[0].time;
  const length = Math.floor((samples[samples.length - 1].time - start) * rate) + 1;
  const track: ColorTrack = { rate, r: new Float64Array(length), g: new Float64Array(length), b: new Float64Array(length) };
  let left = 0;
  for (let i = 0; i < length; i++) {
    const time = start + i / rate;
    while (left < samples.length - 2 && samples[left + 1].time < time) left++;
    const before = samples[left];
    const after = samples[left + 1];
    const mix = Math.min(1, Math.max(0, (time - before.time) / (after.time - before.time)));
    const from = before.regions[region];
    const to = after.regions[region];
    track.r[i] = from.r + mix * (to.r - from.r);
    track.g[i] = from.g + mix * (to.g - from.g);
    track.b[i] = from.b + mix * (to.b - from.b);
  }
  return track;
}
