export const MIN_BPM = 45;
export const MAX_BPM = 180;
const BPM_STEP = 0.5;
const PEAK_HALF_WIDTH_BPM = 6;
const PERIOD_PEAK_RATIO = 0.85;

export interface SpectralRate {
  bpm: number;
  concentration: number;
}

function peakOffset(before: number, peak: number, after: number): number {
  const curve = before - 2 * peak + after;
  return curve === 0 ? 0 : (0.5 * (before - after)) / curve;
}

function powerSpectrum(signal: Float64Array, rate: number): number[] {
  const powers: number[] = [];
  const last = signal.length - 1;
  for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm += BPM_STEP) {
    const step = (2 * Math.PI * bpm) / 60 / rate;
    let real = 0;
    let imaginary = 0;
    for (let i = 0; i <= last; i++) {
      const value = signal[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / last));
      real += value * Math.cos(step * i);
      imaginary += value * Math.sin(step * i);
    }
    powers.push(real * real + imaginary * imaginary);
  }
  return powers;
}

export function spectralRate(signal: Float64Array, rate: number): SpectralRate | null {
  const powers = powerSpectrum(signal, rate);
  const total = powers.reduce((sum, power) => sum + power, 0);
  if (!(total > 0)) return null;
  const peak = powers.indexOf(Math.max(...powers));
  if (peak === 0 || peak === powers.length - 1) return null;
  const bpm = MIN_BPM + BPM_STEP * (peak + peakOffset(powers[peak - 1], powers[peak], powers[peak + 1]));
  const near = powers.reduce((sum, power, i) => {
    const candidate = MIN_BPM + BPM_STEP * i;
    const belongs = Math.abs(candidate - bpm) <= PEAK_HALF_WIDTH_BPM || Math.abs(candidate - 2 * bpm) <= PEAK_HALF_WIDTH_BPM;
    return belongs ? sum + power : sum;
  }, 0);
  return { bpm, concentration: near / total };
}

export function periodRate(signal: Float64Array, rate: number): number | null {
  const shortest = Math.floor((60 / MAX_BPM) * rate);
  const longest = Math.ceil((60 / MIN_BPM) * rate);
  const similarity: number[] = [];
  for (let lag = 0; lag <= longest + 1; lag++) {
    let sum = 0;
    for (let i = lag; i < signal.length; i++) sum += signal[i] * signal[i - lag];
    similarity[lag] = sum;
  }
  const peaks: number[] = [];
  for (let lag = Math.max(1, shortest); lag <= longest; lag++) {
    const value = similarity[lag];
    if (value > 0 && value >= similarity[lag - 1] && value > similarity[lag + 1]) peaks.push(lag);
  }
  if (!peaks.length) return null;
  const strongest = Math.max(...peaks.map((lag) => similarity[lag]));
  const period = peaks.find((lag) => similarity[lag] >= PERIOD_PEAK_RATIO * strongest)!;
  return (60 * rate) / (period + peakOffset(similarity[period - 1], similarity[period], similarity[period + 1]));
}
