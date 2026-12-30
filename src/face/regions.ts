import type { Point } from "./skin";

const FOREHEAD = [67, 109, 10, 338, 297, 299, 337, 151, 108, 69];
const RIGHT_CHEEK = [117, 118, 101, 36, 205, 187, 123];
const LEFT_CHEEK = [346, 347, 330, 266, 425, 411, 352];
const RIGHT_EDGE = 234;
const LEFT_EDGE = 454;

export function skinRegions(landmarks: Point[]): Point[][] {
  return [FOREHEAD, RIGHT_CHEEK, LEFT_CHEEK].map((region) => region.map((index) => landmarks[index]));
}

export function facePosition(landmarks: Point[]) {
  const right = landmarks[RIGHT_EDGE];
  const left = landmarks[LEFT_EDGE];
  return {
    x: (right.x + left.x) / 2,
    y: (right.y + left.y) / 2,
    width: Math.hypot(left.x - right.x, left.y - right.y),
  };
}
