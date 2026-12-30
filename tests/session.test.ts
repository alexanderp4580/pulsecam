import { describe, expect, test } from "vitest";
import { PulseSession, type Frame } from "../src/session";
import { skinSamples } from "./synthetic";

const STILL_FACE = { x: 320, y: 240, width: 200 };

function frames(seconds: number, from = 0, change: (frame: Frame) => Partial<Frame> = () => ({}), options = {}): Frame[] {
  return skinSamples({ bpm: 72, seconds, ...options }).map(({ time, regions }) => {
    const frame: Frame = { time: from + time, face: STILL_FACE, regions };
    return { ...frame, ...change(frame) };
  });
}

function sessionAfter(...parts: Frame[][]): PulseSession {
  const session = new PulseSession();
  for (const frame of parts.flat()) session.add(frame);
  return session;
}

describe("PulseSession", () => {
  test("asks for a face before any face is seen", () => {
    expect(new PulseSession().view()).toMatchObject({ state: "no-face", bpm: null });
  });

  test("counts down without a number during the first seconds", () => {
    const view = sessionAfter(frames(5)).view();
    expect(view.state).toBe("measuring");
    expect(view.bpm).toBeNull();
    expect(view.secondsLeft).toBeGreaterThan(5);
    expect(view.secondsLeft).toBeLessThan(11);
  });

  test("shows the pulse after 20 still seconds", () => {
    const view = sessionAfter(frames(20)).view();
    expect(view.state).toBe("reading");
    expect(Math.abs(view.bpm! - 72)).toBeLessThan(1.5);
    expect(view.wave.length).toBeGreaterThan(60);
  });

  test("follows a pulse that changes", () => {
    const view = sessionAfter(frames(20), frames(30, 20, undefined, { bpm: 95 })).view();
    expect(view.state).toBe("reading");
    expect(Math.abs(view.bpm! - 95)).toBeLessThan(2);
  });

  test("reports a weak signal and no number when there is no pulse", () => {
    const view = sessionAfter(frames(25, 0, undefined, { pulse: 0, noise: 0.004 })).view();
    expect(view).toMatchObject({ state: "weak", bpm: null });
  });

  test("keeps measuring through a face loss shorter than half a second", () => {
    const blink = (frame: Frame) => (frame.time > 10 && frame.time < 10.3 ? { face: null, regions: null } : {});
    expect(sessionAfter(frames(20, 0, blink)).view().state).toBe("reading");
  });

  test("starts again after the face was gone for two seconds", () => {
    const gone = frames(2, 20, () => ({ face: null, regions: null }));
    expect(sessionAfter(frames(20), gone).view()).toMatchObject({ state: "no-face", bpm: null });
    expect(sessionAfter(frames(20), gone, frames(3, 22)).view().state).toBe("measuring");
  });

  test("starts again after the camera paused", () => {
    expect(sessionAfter(frames(20), frames(3, 30)).view().state).toBe("measuring");
  });

  test("asks to hold still when the head moves", () => {
    const moving = (frame: Frame) => ({ face: { ...STILL_FACE, x: 320 + 60 * Math.sin(frame.time * 4) } });
    expect(sessionAfter(frames(20), frames(3, 20, moving)).view()).toMatchObject({ state: "moving", bpm: null });
  });

  test("asks for more light on dark skin pixels", () => {
    expect(sessionAfter(frames(5, 0, () => ({ regions: [{ r: 30, g: 22, b: 20 }] }))).view().state).toBe("dark");
  });

  test("asks for less light when a color is clipped", () => {
    expect(sessionAfter(frames(5, 0, () => ({ regions: [{ r: 150, g: 110, b: 100 }, { r: 254, g: 220, b: 200 }] }))).view().state).toBe("bright");
  });
});
