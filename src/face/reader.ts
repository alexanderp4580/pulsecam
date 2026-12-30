import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { Frame } from "../session";
import type { Color } from "../signal/types";
import { Pacer } from "./pacer";
import { facePosition, skinRegions } from "./regions";
import { meanColor, type Point } from "./skin";

type FaceFrame = Omit<Frame, "time">;

interface FoundFace {
  face: NonNullable<Frame["face"]>;
  regions: Point[][];
}

const SEARCH_INTERVAL_MS = 100;
const SEARCH_TIME_SHARE = 0.25;

export class FaceReader {
  private readonly canvas = document.createElement("canvas");
  private readonly context = this.canvas.getContext("2d", { willReadFrequently: true })!;
  private readonly pacer = new Pacer(SEARCH_INTERVAL_MS, SEARCH_TIME_SHARE);
  private found: FoundFace | null = null;

  private constructor(private readonly landmarker: FaceLandmarker) {}

  static async load(): Promise<FaceReader> {
    const base = new URL("./", document.baseURI).href;
    const files = await FilesetResolver.forVisionTasks(`${base}wasm`);
    const landmarker = await FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${base}models/face_landmarker.task`, delegate: "CPU" },
      runningMode: "VIDEO",
      numFaces: 1,
    });
    return new FaceReader(landmarker);
  }

  read(video: HTMLVideoElement): FaceFrame {
    const { videoWidth: width, videoHeight: height } = video;
    if (!width || !height) return { face: null, regions: null };
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.found = null;
    }
    this.context.drawImage(video, 0, 0);
    this.searchWhenDue();
    if (!this.found) return { face: null, regions: null };
    return { face: this.found.face, regions: this.colorsOf(this.found.regions) };
  }

  private searchWhenDue(): void {
    const started = performance.now();
    if (!this.pacer.due(started)) return;
    const [face] = this.landmarker.detectForVideo(this.canvas, started).faceLandmarks;
    this.pacer.ran(started, performance.now() - started);
    const { width, height } = this.canvas;
    const landmarks = face?.map((point) => ({ x: point.x * width, y: point.y * height }));
    this.found = landmarks ? { face: facePosition(landmarks), regions: skinRegions(landmarks) } : null;
  }

  private colorsOf(regions: Point[][]): Color[] | null {
    const points = regions.flat();
    const left = Math.max(0, Math.floor(Math.min(...points.map((point) => point.x))));
    const top = Math.max(0, Math.floor(Math.min(...points.map((point) => point.y))));
    const right = Math.min(this.canvas.width, Math.ceil(Math.max(...points.map((point) => point.x))));
    const bottom = Math.min(this.canvas.height, Math.ceil(Math.max(...points.map((point) => point.y))));
    if (right <= left || bottom <= top) return null;
    const pixels = this.context.getImageData(left, top, right - left, bottom - top);
    const colors = regions.map((region) => meanColor(pixels, region.map(({ x, y }) => ({ x: x - left, y: y - top }))));
    return colors.every((color) => color !== null) ? colors : null;
  }
}
