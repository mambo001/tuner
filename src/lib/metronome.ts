export const MIN_BPM = 40;
export const MAX_BPM = 240;

export interface Meter {
  id: string;
  /** Clicks in one bar. */
  beats: number;
  /** Beats besides the first that get a lighter accent: the 4 of 6/8. */
  secondary?: readonly number[];
}

export const METERS: readonly Meter[] = [
  { id: "2/4", beats: 2 },
  { id: "3/4", beats: 3 },
  { id: "4/4", beats: 4 },
  { id: "6/8", beats: 6, secondary: [3] },
];

export function meterById(id: string): Meter {
  return METERS.find((meter) => meter.id === id) ?? METERS[2]!;
}

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 100;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

export type Accent = "strong" | "light" | "none";

export interface Click {
  /** When it sounds, in seconds on the audio clock. */
  time: number;
  /** Which beat of the bar, counted from 0. */
  beat: number;
  accent: Accent;
}

export interface Position {
  /** When the next click is due, in seconds on the audio clock. */
  nextTime: number;
  /** Which beat of the bar that click is, counted from 0. */
  nextBeat: number;
}

/**
 * The clicks that are due before `until`, and where the count then stands.
 * It is called every few milliseconds with a time a little in the future, so
 * that each click is handed to the audio clock ahead of time and lands exactly,
 * however busy the screen is. The tempo may change between calls.
 */
export function clicksUntil(
  position: Position,
  bpm: number,
  meter: Meter,
  until: number,
): { clicks: Click[]; position: Position } {
  const interval = 60 / clampBpm(bpm);
  const clicks: Click[] = [];
  let { nextTime, nextBeat } = position;
  nextBeat %= meter.beats;

  while (nextTime < until) {
    clicks.push({
      time: nextTime,
      beat: nextBeat,
      accent: nextBeat === 0 ? "strong" : meter.secondary?.includes(nextBeat) ? "light" : "none",
    });
    nextTime += interval;
    nextBeat = (nextBeat + 1) % meter.beats;
  }
  return { clicks, position: { nextTime, nextBeat } };
}

/**
 * The tempo that a row of taps asks for, or null while there are too few.
 * `taps` are times in milliseconds. Only the run of taps since the last long
 * pause counts, so that tapping again later starts afresh.
 */
export function tapTempo(taps: readonly number[]): number | null {
  const longestGap = 60_000 / MIN_BPM + 500;
  let start = taps.length - 1;
  while (start > 0 && taps[start]! - taps[start - 1]! <= longestGap) start--;
  // The last six taps say enough, and follow a change of mind sooner.
  const run = taps.slice(Math.max(start, taps.length - 6));
  if (run.length < 2) return null;
  const average = (run.at(-1)! - run[0]!) / (run.length - 1);
  return clampBpm(60_000 / average);
}
