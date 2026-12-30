import type { Color } from "../signal/types";

export interface Point {
  x: number;
  y: number;
}

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

function rowCrossings(polygon: Point[], y: number): number[] {
  const crossings: number[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const from = polygon[i];
    const to = polygon[(i + 1) % polygon.length];
    if (from.y <= y !== to.y <= y) crossings.push(from.x + ((y - from.y) / (to.y - from.y)) * (to.x - from.x));
  }
  return crossings.sort((a, b) => a - b);
}

export function meanColor(pixels: Pixels, polygon: Point[]): Color | null {
  let r = 0, g = 0, b = 0, count = 0;
  const heights = polygon.map((point) => point.y);
  const top = Math.max(0, Math.floor(Math.min(...heights)));
  const bottom = Math.min(pixels.height - 1, Math.ceil(Math.max(...heights)));
  for (let row = top; row <= bottom; row++) {
    const crossings = rowCrossings(polygon, row + 0.5);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const left = Math.max(0, Math.ceil(crossings[i] - 0.5));
      const right = Math.min(pixels.width - 1, Math.ceil(crossings[i + 1] - 0.5) - 1);
      for (let column = left; column <= right; column++) {
        const offset = (row * pixels.width + column) * 4;
        r += pixels.data[offset];
        g += pixels.data[offset + 1];
        b += pixels.data[offset + 2];
        count++;
      }
    }
  }
  return count ? { r: r / count, g: g / count, b: b / count } : null;
}
