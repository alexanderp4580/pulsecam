import { describe, expect, test } from "vitest";
import { estimatePulse } from "../src/signal/estimate";
import { skinSamples } from "./synthetic";

describe("estimatePulse", () => {
  test.each([48, 60, 72, 87, 110, 150])("reads %i BPM within 1 BPM from a clean signal", (bpm) => {
    const result = estimatePulse(skinSamples({ bpm, seconds: 15 }));
    expect(result.reliable).toBe(true);
    expect(Math.abs(result.bpm - bpm)).toBeLessThan(1);
  });

  test("reads the pulse at 15 fps with uneven frame times", () => {
    const result = estimatePulse(skinSamples({ bpm: 66, seconds: 15, fps: 15, jitter: 0.6 }));
    expect(result.reliable).toBe(true);
    expect(Math.abs(result.bpm - 66)).toBeLessThan(1.5);
  });

  test("ignores slow light changes that are ten times stronger than the pulse", () => {
    const result = estimatePulse(skinSamples({ bpm: 72, seconds: 15, lightDrift: 0.1 }));
    expect(result.reliable).toBe(true);
    expect(Math.abs(result.bpm - 72)).toBeLessThan(1.5);
  });

  test("ignores a periodic brightness change inside the pulse range", () => {
    const result = estimatePulse(skinSamples({ bpm: 72, seconds: 15, lightFlickerBpm: 115 }));
    expect(result.reliable).toBe(true);
    expect(Math.abs(result.bpm - 72)).toBeLessThan(1.5);
  });

  test("calls noise without a pulse reliable in at most 2 of 200 runs", () => {
    let accepted = 0;
    for (let seed = 0; seed < 200; seed++) {
      if (estimatePulse(skinSamples({ bpm: 72, seconds: 15, pulse: 0, noise: 0.004, seed })).reliable) accepted++;
    }
    expect(accepted).toBeLessThanOrEqual(2);
  });

  test.each([
    { noise: 0.007, accepts: 50 },
    { noise: 0.01, accepts: 0 },
  ])("never accepts a wrong number at noise $noise", ({ noise, accepts }) => {
    let accepted = 0;
    for (let seed = 0; seed < 100; seed++) {
      const result = estimatePulse(skinSamples({ bpm: 72, seconds: 15, noise, seed }));
      if (!result.reliable) continue;
      accepted++;
      expect(Math.abs(result.bpm - 72)).toBeLessThan(5);
    }
    expect(accepted).toBeGreaterThan(accepts);
  });

  test("rejects a rhythm that each skin region shows at a different moment", () => {
    const shifted = skinSamples({ bpm: 60, seconds: 15, regionDelay: [0, 0.33, 0.67] });
    expect(estimatePulse(shifted).reliable).toBe(false);
  });

  test("reads the pulse when hair covers one skin region", () => {
    const result = estimatePulse(skinSamples({ bpm: 72, seconds: 15, regionPulse: [0, 1, 1] }));
    expect(result.reliable).toBe(true);
    expect(Math.abs(result.bpm - 72)).toBeLessThan(1);
  });

  test("rejects a rhythm that only one skin region shows", () => {
    expect(estimatePulse(skinSamples({ bpm: 72, seconds: 15, regionPulse: [1, 0, 0] })).reliable).toBe(false);
  });

  test("rejects a fast pulse that a slow camera would show as a slower one", () => {
    expect(estimatePulse(skinSamples({ bpm: 170, seconds: 15, fps: 4 })).reliable).toBe(false);
  });

  test("returns an unreliable result for a constant color", () => {
    const still = skinSamples({ bpm: 72, seconds: 15, pulse: 0, noise: 0 });
    expect(estimatePulse(still).reliable).toBe(false);
  });
});
