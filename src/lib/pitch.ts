export interface Pitch {
  hz: number;
  /** From 0 to 1: how much the sound repeats itself. A clean note is near 1. */
  clarity: number;
}

export interface PitchOptions {
  /** The lowest pitch looked for. 38 Hz is just under a bass guitar's low E. */
  minHz?: number;
  maxHz?: number;
  /** Below this the sound is taken for noise and no pitch is given. */
  minClarity?: number;
  /** Below this loudness (root mean square) it counts as silence. */
  minLevel?: number;
}

/**
 * How eagerly the first strong peak is taken over a slightly stronger later
 * one. The later one would be a whole octave or more too low.
 */
const FIRST_PEAK_SHARE = 0.9;

/**
 * The pitch of one stretch of sound, or null when there is none to speak of.
 *
 * This is the McLeod pitch method. The sound is compared with itself shifted
 * by ever more samples; where the two match best, the shift is one period of
 * the note. Taking the first good match, and not the very best, keeps a string
 * with loud overtones from being read an octave off.
 */
export function detectPitch(
  samples: Float32Array,
  sampleRate: number,
  { minHz = 38, maxHz = 1400, minClarity = 0.85, minLevel = 0.01 }: PitchOptions = {},
): Pitch | null {
  const size = samples.length;
  const maxLag = Math.min(Math.ceil(sampleRate / minHz), Math.floor(size / 2));
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));
  if (maxLag <= minLag + 1) return null;

  let energy = 0;
  for (let i = 0; i < size; i++) energy += samples[i]! * samples[i]!;
  if (Math.sqrt(energy / size) < minLevel) return null;

  // match[lag] runs from -1 (opposite) to 1 (the same) for each shift.
  const match = new Float32Array(maxLag + 1);
  // The energy of the two stretches being compared, kept up to date per shift.
  let both = 2 * energy;
  match[0] = 1;
  for (let lag = 1; lag <= maxLag; lag++) {
    const head = samples[lag - 1]!;
    const tail = samples[size - lag]!;
    both -= head * head + tail * tail;
    let product = 0;
    for (let i = 0, end = size - lag; i < end; i++) product += samples[i]! * samples[i + lag]!;
    match[lag] = both > 0 ? (2 * product) / both : 0;
  }

  // The highest point of each stretch where the match is positive, leaving
  // out the first stretch, which is the sound matching itself unshifted.
  const peaks: number[] = [];
  let lag = 1;
  while (lag <= maxLag && match[lag]! > 0) lag++;
  while (lag <= maxLag) {
    while (lag <= maxLag && match[lag]! <= 0) lag++;
    let top = -1;
    while (lag <= maxLag && match[lag]! > 0) {
      if (top < 0 || match[lag]! > match[top]!) top = lag;
      lag++;
    }
    // A stretch cut off by the end of the range has no known top.
    if (top > 0 && top >= minLag && (lag <= maxLag || top < maxLag)) peaks.push(top);
  }
  if (peaks.length === 0) return null;

  let highest = 0;
  for (const peak of peaks) highest = Math.max(highest, match[peak]!);
  const chosen = peaks.find((peak) => match[peak]! >= FIRST_PEAK_SHARE * highest)!;

  // The true top lies between samples: fit a parabola through three points.
  const before = match[chosen - 1]!;
  const at = match[chosen]!;
  const after = chosen < maxLag ? match[chosen + 1]! : at;
  const bend = before - 2 * at + after;
  const shift = bend === 0 ? 0 : (0.5 * (before - after)) / bend;
  const clarity = Math.min(1, at - 0.25 * (before - after) * shift);

  if (clarity < minClarity) return null;
  return { hz: sampleRate / (chosen + shift), clarity };
}
