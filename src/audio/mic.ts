import { audioContext } from "./context.ts";

/** How many samples the pitch is worked out from: about 90 ms of sound. */
export const FRAME = 4096;

export type MicFailure =
  /** The person or the browser said no. */
  | "denied"
  /** No microphone on this device. */
  | "no-microphone"
  /** This browser, or this page without https, cannot use one. */
  | "unsupported"
  /** The browser wants a tap before any audio may start. */
  | "needs-tap"
  | "failed";

export class MicError extends Error {
  readonly reason: MicFailure;

  constructor(reason: MicFailure) {
    super(`microphone: ${reason}`);
    this.reason = reason;
  }
}

export interface Mic {
  sampleRate: number;
  /** The most recent FRAME samples. The same array is filled again each time. */
  read(): Float32Array;
  stop(): void;
}

function failureOf(error: unknown): MicFailure {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "no-microphone";
  return "failed";
}

/**
 * Starts listening. `afterTap` says that a tap led here, which is when the
 * browser lets audio start; without one this only succeeds where the browser
 * allows it anyway, and otherwise fails with "needs-tap".
 */
export async function openMic({ afterTap }: { afterTap: boolean }): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") {
    throw new MicError("unsupported");
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // What a phone does to make speech clearer bends the pitch of a string.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
  } catch (error) {
    throw new MicError(failureOf(error));
  }
  const release = () => stream.getTracks().forEach((track) => track.stop());

  const ctx = audioContext();
  if (ctx.state !== "running") {
    const resumed = ctx.resume().then(() => true);
    const waited = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 600));
    const running = await (afterTap ? resumed : Promise.race([resumed, waited])).catch(() => false);
    if (!running) {
      release();
      throw new MicError(afterTap ? "failed" : "needs-tap");
    }
  }

  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = FRAME;
  source.connect(analyser);
  const samples = new Float32Array(FRAME);

  return {
    sampleRate: ctx.sampleRate,
    read() {
      analyser.getFloatTimeDomainData(samples);
      return samples;
    },
    stop() {
      source.disconnect();
      release();
    },
  };
}

/** Whether the microphone was allowed on an earlier visit, as far as can be told. */
export async function micAlreadyAllowed(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state === "granted";
  } catch {
    // Some browsers will not say; the Start button covers those.
    return false;
  }
}
