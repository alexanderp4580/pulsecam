import { strongestAgreement } from "./agreement";
import { bandpass } from "./bandpass";
import { pulseSignal } from "./pos";
import { MAX_BPM, MIN_BPM, periodRate, spectralRate } from "./rate";
import { resample } from "./resample";
import type { ColorSample } from "./types";

const ANALYSIS_RATE = 30;
const MAX_DISAGREEMENT_BPM = 4;
const MIN_CONCENTRATION = 0.45;
const MIN_REGION_AGREEMENT = 0.4;
const MIN_FRAME_RATE = 8;
const SMALLEST_SIGNAL = 1e-9;

export interface PulseEstimate {
  reliable: boolean;
  bpm: number;
  quality: number;
  wave: Float64Array;
}

export function estimatePulse(samples: ColorSample[]): PulseEstimate {
  const waves = samples[0].regions.map((_, region) =>
    bandpass(pulseSignal(resample(samples, region, ANALYSIS_RATE)), MIN_BPM / 60, MAX_BPM / 60, ANALYSIS_RATE),
  );
  const wave = waves[0].map((_, i) => waves.reduce((sum, regionWave) => sum + regionWave[i], 0) / waves.length);
  const unreliable = { reliable: false, bpm: 0, quality: 0, wave };
  if (!wave.some((value) => Math.abs(value) > SMALLEST_SIGNAL)) return unreliable;

  const duration = samples[samples.length - 1].time - samples[0].time;
  if ((samples.length - 1) / duration < MIN_FRAME_RATE) return unreliable;

  if (strongestAgreement(waves) < MIN_REGION_AGREEMENT) return unreliable;

  const spectral = spectralRate(wave, ANALYSIS_RATE);
  const period = periodRate(wave, ANALYSIS_RATE);
  if (!spectral || !period) return unreliable;

  const agree = Math.abs(spectral.bpm - period) <= MAX_DISAGREEMENT_BPM;
  return {
    reliable: agree && spectral.concentration >= MIN_CONCENTRATION,
    bpm: spectral.bpm,
    quality: spectral.concentration,
    wave,
  };
}
