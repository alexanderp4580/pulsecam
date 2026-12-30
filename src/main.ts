import { CameraError, closeCamera, onEachFrame, openCamera } from "./camera";
import { FaceReader } from "./face/reader";
import { Screen } from "./screen";
import { PulseSession } from "./session";
import "./style.css";

const screen = new Screen();
let reader: Promise<FaceReader> | null = null;
let stopFrames: (() => void) | null = null;
let wakeLock: WakeLockSentinel | null = null;

function loadReader(): Promise<FaceReader> {
  reader ??= FaceReader.load().catch((error) => {
    reader = null;
    throw error;
  });
  return reader;
}

function measure(faceReader: FaceReader): void {
  const session = new PulseSession();
  stopFrames = onEachFrame(screen.video, (milliseconds) => {
    const time = milliseconds / 1000;
    const { face, regions } = faceReader.read(screen.video);
    session.add({ time, face, regions });
    screen.show(session.view(), face, time);
  });
}

async function start(): Promise<void> {
  screen.button.disabled = true;
  screen.loading();
  try {
    const [faceReader] = await Promise.all([loadReader(), openCamera(screen.video)]);
    wakeLock = (await navigator.wakeLock?.request("screen").catch(() => null)) ?? null;
    measure(faceReader);
  } catch (error) {
    stop();
    screen.failed(error instanceof CameraError ? error.failure : "failed");
  }
  screen.button.disabled = false;
}

function stop(): void {
  stopFrames?.();
  stopFrames = null;
  closeCamera(screen.video);
  void wakeLock?.release();
  wakeLock = null;
  screen.idle();
}

screen.button.addEventListener("click", () => (stopFrames ? stop() : void start()));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && stopFrames) stop();
});
