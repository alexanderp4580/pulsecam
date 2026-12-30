import { mean, standardDeviation } from "./statistics";

function correlation(first: Float64Array, second: Float64Array): number {
  const spread = standardDeviation(first) * standardDeviation(second);
  if (!spread) return 0;
  const firstMean = mean(first);
  const secondMean = mean(second);
  let sum = 0;
  for (let i = 0; i < first.length; i++) sum += (first[i] - firstMean) * (second[i] - secondMean);
  return sum / first.length / spread;
}

export function strongestAgreement(waves: Float64Array[]): number {
  let strongest = 0;
  waves.forEach((wave, i) => {
    for (const other of waves.slice(i + 1)) strongest = Math.max(strongest, correlation(wave, other));
  });
  return strongest;
}
