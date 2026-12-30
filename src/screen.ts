import type { CameraFailure } from "./camera";
import type { FacePosition, SessionView } from "./session";
import { drawWave } from "./wave";

const SQUARES = 14;
const FRAME_WIDTH = 1.35;
const FRAME_HEIGHT = 1.7;
const FRAME_LIFT = 0.05;

const LABELS: Record<string, string> = {
  "no-face": "Put your face in the frame",
  moving: "Hold still",
  dark: "Add light",
  bright: "Reduce light",
  weak: "Add light and hold still",
  blocked: "Allow the camera in the browser settings",
  missing: "No camera found",
  failed: "The camera or face finder did not start",
};

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

export class Screen {
  readonly video = find<HTMLVideoElement>("video");
  readonly button = find<HTMLButtonElement>("button");
  private readonly camera = find<HTMLElement>(".camera");
  private readonly frame = find<HTMLElement>(".focus");
  private readonly number = find<HTMLElement>("output");
  private readonly status = find<HTMLElement>(".hint");
  private readonly progress = find<HTMLElement>(".squares");
  private readonly wave = find<HTMLCanvasElement>(".wave");
  private readonly squares: HTMLElement[];

  constructor() {
    this.squares = Array.from({ length: SQUARES }, () => this.progress.appendChild(document.createElement("i")));
  }

  idle(): void {
    this.setState("idle");
    this.placeFrame(null);
    this.button.ariaLabel = "Start";
    drawWave(this.wave, null, 0);
  }

  loading(): void {
    this.number.textContent = "";
    this.setState("loading");
  }

  failed(failure: CameraFailure): void {
    this.setState(failure);
  }

  show(view: SessionView, face: FacePosition | null, now: number): void {
    this.setState(view.state);
    this.button.ariaLabel = "Stop";
    this.placeFrame(face);
    const filled = view.state === "measuring" ? SQUARES - view.secondsLeft : 0;
    this.squares.forEach((square, i) => {
      square.className = i < filled ? "done" : i === filled ? "now" : "";
    });
    const text = view.bpm === null ? "" : String(Math.round(view.bpm));
    if (this.number.textContent !== text) this.number.textContent = text;
    drawWave(this.wave, view, now);
  }

  private setState(state: string): void {
    if (document.body.dataset.state === state) return;
    document.body.dataset.state = state;
    this.status.ariaLabel = LABELS[state] ?? "";
  }

  private placeFrame(face: FacePosition | null): void {
    const { videoWidth, videoHeight } = this.video;
    if (!face || !videoWidth) {
      this.frame.removeAttribute("style");
      return;
    }
    const { clientWidth, clientHeight } = this.camera;
    const scale = Math.max(clientWidth / videoWidth, clientHeight / videoHeight);
    const width = face.width * FRAME_WIDTH * scale;
    const height = face.width * FRAME_HEIGHT * scale;
    const x = clientWidth / 2 - (face.x - videoWidth / 2) * scale;
    const y = clientHeight / 2 + (face.y - FRAME_LIFT * face.width - videoHeight / 2) * scale;
    Object.assign(this.frame.style, {
      width: `${width}px`,
      height: `${height}px`,
      transform: `translate(${x - width / 2}px, ${y - height / 2}px)`,
    });
  }
}
