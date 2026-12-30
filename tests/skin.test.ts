import { expect, test } from "vitest";
import { meanColor } from "../src/face/skin";

function image(width: number, height: number, color: (x: number, y: number) => number[]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set([...color(x, y), 255], (y * width + x) * 4);
  return { data, width, height };
}

const square = (x: number, y: number, size: number) => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

test("averages only the pixels inside the polygon", () => {
  const picture = image(40, 20, (x) => (x < 20 ? [100, 50, 20] : [200, 150, 120]));
  expect(meanColor(picture, square(2, 2, 10))).toEqual({ r: 100, g: 50, b: 20 });
  expect(meanColor(picture, square(24, 2, 10))).toEqual({ r: 200, g: 150, b: 120 });
});

test("follows slanted edges", () => {
  const picture = image(20, 20, (x, y) => (x + y < 18 ? [10, 20, 30] : [250, 250, 250]));
  const triangle = [{ x: 0, y: 0 }, { x: 16, y: 0 }, { x: 0, y: 16 }];
  expect(meanColor(picture, triangle)).toEqual({ r: 10, g: 20, b: 30 });
});

test("ignores the part outside the picture", () => {
  const picture = image(10, 10, () => [90, 80, 70]);
  expect(meanColor(picture, square(-5, -5, 10))).toEqual({ r: 90, g: 80, b: 70 });
});

test("returns nothing when no pixel is inside", () => {
  expect(meanColor(image(10, 10, () => [1, 2, 3]), square(50, 50, 5))).toBeNull();
});
