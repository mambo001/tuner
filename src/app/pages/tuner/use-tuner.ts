import { useCallback, useEffect, useRef, useState } from "react";

import { MicError, openMic, micAlreadyAllowed, type Mic, type MicFailure } from "../../../audio/mic.ts";
import { centsBetween, midiToHz, nearestNote } from "../../../lib/notes.ts";
import { detectPitch } from "../../../lib/pitch.ts";
import { Steady } from "../../../lib/steady.ts";
import { nearestString } from "../../../lib/tunings.ts";

export type TunerStatus = "idle" | "starting" | "listening" | Exclude<MicFailure, "needs-tap">;

export interface Reading {
  hz: number;
  /** The note being tuned to. */
  midi: number;
  /** Which string that is, or null in chromatic mode. */
  string: number | null;
  /** How far off, already calmed down. Negative is flat. */
  cents: number;
  close: boolean;
  inTune: boolean;
  /** False once the note has died away and this is only the last thing heard. */
  sounding: boolean;
}

interface Target {
  /** The open strings as note numbers; empty in chromatic mode. */
  strings: readonly number[];
  a4: number;
  /** The string to stay on, or null to follow whichever is played. */
  locked: number | null;
  onTuned: (string: number) => void;
}

/** How often the pitch is worked out. Twenty times a second reads as live. */
const EVERY_MS = 50;
/** How long the last reading stays up after the note has died away. */
const LINGER_MS = 2000;

/**
 * Listens through the microphone and says which note is being played and how
 * far it is from the string it belongs to.
 */
export function useTuner(target: Target) {
  const [status, setStatus] = useState<TunerStatus>("idle");
  const [reading, setReading] = useState<Reading | null>(null);

  const latest = useRef(target);
  latest.current = target;
  const mic = useRef<Mic | null>(null);
  const wanted = useRef(false);
  const mutedUntil = useRef(0);
  const steady = useRef(new Steady());
  const current = useRef<{ key: string; heardAt: number } | null>(null);
  const candidate = useRef<{ key: string; count: number } | null>(null);

  const forget = useCallback(() => {
    steady.current.reset();
    current.current = null;
    candidate.current = null;
    setReading(null);
  }, []);

  const tick = useCallback(() => {
    const open = mic.current;
    if (!open) return;
    const now = performance.now();
    const pitch = now < mutedUntil.current ? null : detectPitch(open.read(), open.sampleRate);

    if (!pitch) {
      const last = current.current;
      if (last && now - last.heardAt > LINGER_MS) forget();
      else if (last) setReading((shown) => (shown?.sounding ? { ...shown, sounding: false } : shown));
      return;
    }

    const { strings, a4, locked, onTuned } = latest.current;
    const string = strings.length === 0 ? null : (locked ?? nearestString(pitch.hz, strings, a4));
    const midi = string === null ? nearestNote(pitch.hz, a4).midi : strings[string]!;
    const key = `${string}:${midi}`;

    // The first instant of a pluck can read as anything. Another note is only
    // believed once it is heard twice in a row.
    if (current.current?.key !== key) {
      const seen = candidate.current?.key === key ? candidate.current.count + 1 : 1;
      candidate.current = { key, count: seen };
      if (seen < 2) return;
      steady.current.reset();
    }
    candidate.current = null;
    current.current = { key, heardAt: now };

    const steadied = steady.current.push(centsBetween(pitch.hz, midiToHz(midi, a4)), now);
    setReading({ hz: pitch.hz, midi, string, ...steadied, sounding: true });
    if (steadied.inTune && string !== null) onTuned(string);
  }, [forget]);

  const open = useCallback(async (afterTap: boolean) => {
    if (mic.current) return;
    setStatus("starting");
    try {
      const opened = await openMic({ afterTap });
      // Stopped, or left for another screen, while the browser was asking.
      if (!wanted.current || mic.current) return opened.stop();
      mic.current = opened;
      setStatus("listening");
    } catch (error) {
      const reason = error instanceof MicError ? error.reason : "failed";
      setStatus(reason === "needs-tap" ? "idle" : reason);
    }
  }, []);

  const close = useCallback(() => {
    mic.current?.stop();
    mic.current = null;
  }, []);

  const start = useCallback(() => {
    wanted.current = true;
    void open(true);
  }, [open]);

  const stop = useCallback(() => {
    wanted.current = false;
    close();
    forget();
    setStatus("idle");
  }, [close, forget]);

  /** Stops listening for a while, as when the app itself plays a note. */
  const muteFor = useCallback((ms: number) => {
    mutedUntil.current = performance.now() + ms;
  }, []);

  // Where the microphone was allowed before, listening starts by itself.
  useEffect(() => {
    let left = false;
    void micAlreadyAllowed().then((allowed) => {
      if (!allowed || left) return;
      wanted.current = true;
      void open(false);
    });
    return () => {
      left = true;
      wanted.current = false;
      close();
    };
  }, [open, close]);

  useEffect(() => {
    if (status !== "listening") return;
    const timer = setInterval(tick, EVERY_MS);
    return () => clearInterval(timer);
  }, [status, tick]);

  // In the background the microphone is let go, and picked up again on return.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (!mic.current) return;
        close();
        forget();
        setStatus("idle");
      } else if (wanted.current) {
        void open(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [open, close, forget]);

  return { status, reading, start, stop, muteFor, forget };
}
