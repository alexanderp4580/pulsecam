import { expect, test } from "vitest";
import { Pacer } from "../src/face/pacer";

test("runs at once, then waits for the shortest interval", () => {
  const pacer = new Pacer(100, 0.25);
  expect(pacer.due(0)).toBe(true);
  pacer.ran(0, 10);
  expect(pacer.due(90)).toBe(false);
  expect(pacer.due(100)).toBe(true);
});

test("runs less often when the work is slow", () => {
  const pacer = new Pacer(100, 0.25);
  pacer.ran(0, 60);
  expect(pacer.due(200)).toBe(false);
  expect(pacer.due(240)).toBe(true);
});
