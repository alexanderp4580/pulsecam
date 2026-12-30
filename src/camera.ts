export type CameraFailure = "blocked" | "missing" | "failed";

export class CameraError extends Error {
  constructor(readonly failure: CameraFailure) {
    super(failure);
  }
}

const FAILURES: Record<string, CameraFailure> = {
  NotAllowedError: "blocked",
  NotFoundError: "missing",
};

export async function openCamera(video: HTMLVideoElement): Promise<void> {
  if (!navigator.mediaDevices) throw new CameraError("blocked");
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
    });
    await video.play();
  } catch (error) {
    throw new CameraError((error instanceof DOMException && FAILURES[error.name]) || "failed");
  }
}

export function closeCamera(video: HTMLVideoElement): void {
  const stream = video.srcObject as MediaStream | null;
  stream?.getTracks().forEach((track) => track.stop());
  video.srcObject = null;
}

export function onEachFrame(video: HTMLVideoElement, handle: (milliseconds: number) => void): () => void {
  let active = true;
  const withCallback = "requestVideoFrameCallback" in video;
  const next = () => {
    if (withCallback) video.requestVideoFrameCallback((now, frame) => run(frame.captureTime ?? now));
    else requestAnimationFrame(run);
  };
  const run = (milliseconds: number) => {
    if (!active) return;
    handle(milliseconds);
    next();
  };
  next();
  return () => {
    active = false;
  };
}
