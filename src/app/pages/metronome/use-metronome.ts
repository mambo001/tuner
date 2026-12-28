import { useCallback, useEffect, useRef, useState } from "react";

import { scheduleClick } from "../../../audio/click.ts";
import { audioContext, runningAudio } from "../../../audio/context.ts";
import { clicksUntil, type Click, type Meter, type Position } from "../../../lib/metronome.ts";

/** How often the clicks that are nearly due are handed to the audio clock. */
const EVERY_MS = 25;
/** How far ahead they are handed over, in seconds. */
const AHEAD = 0.12;
/** In the background a browser only wakes the app about once a second. */
const AHEAD_HIDDEN = 2;

/** Clicks at `bpm` in `meter` while running, and says which beat is sounding. */
export function useMetronome(bpm: number, meter: Meter) {
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState<number | null>(null);

  const latest = useRef({ bpm, meter });
  latest.current = { bpm, meter };
  const position = useRef<Position>({ nextTime: 0, nextBeat: 0 });
  /** Clicks handed over that have not sounded yet, for the beat on screen. */
  const upcoming = useRef<Click[]>([]);

  const start = useCallback(async () => {
    const ctx = await runningAudio();
    position.current = { nextTime: ctx.currentTime + 0.08, nextBeat: 0 };
    upcoming.current = [];
    setRunning(true);
  }, []);

  const stop = useCallback(() => {
    setRunning(false);
    setBeat(null);
  }, []);

  useEffect(() => {
    if (!running) return;
    const ctx = audioContext();

    const tick = () => {
      const ahead = document.visibilityState === "hidden" ? AHEAD_HIDDEN : AHEAD;
      const due = clicksUntil(
        position.current,
        latest.current.bpm,
        latest.current.meter,
        ctx.currentTime + ahead,
      );
      position.current = due.position;
      for (const click of due.clicks) scheduleClick(ctx, click.time, click.accent);
      upcoming.current.push(...due.clicks);

      let sounding: Click | undefined;
      while (upcoming.current[0] && upcoming.current[0].time <= ctx.currentTime) {
        sounding = upcoming.current.shift();
      }
      if (sounding) setBeat(sounding.beat);
    };

    tick();
    const timer = setInterval(tick, EVERY_MS);
    return () => clearInterval(timer);
  }, [running]);

  return { running, beat, start, stop };
}
