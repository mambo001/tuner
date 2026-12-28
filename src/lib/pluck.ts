export interface PluckOptions {
  /** How many overtones the string has. */
  harmonics?: number;
  /** Loudness of the fundamental next to its first overtone at 1. */
  fundamental?: number;
  /**
   * Stiffness: how much each overtone lies above a whole multiple of the
   * fundamental. A steel string is around 0.0001, an ideal one is 0.
   */
  stiffness?: number;
  /** Seconds until the fundamental has faded to about a third. */
  decay?: number;
}

/**
 * The sound of a plucked string as samples between -1 and 1: a fundamental
 * with overtones that fade the faster the higher they are. It is exactly in
 * tune, which is what a reference tone needs and what the tests measure.
 */
export function pluck(
  hz: number,
  sampleRate: number,
  seconds: number,
  { harmonics = 12, fundamental = 1, stiffness = 0, decay = 1.2 }: PluckOptions = {},
): Float32Array {
  const length = Math.round(seconds * sampleRate);
  const samples = new Float32Array(length);
  let peak = 0;

  for (let n = 1; n <= harmonics; n++) {
    const partialHz = n * hz * Math.sqrt(1 + stiffness * n * n);
    // Nothing above half the sample rate can be played back.
    if (partialHz >= sampleRate / 2) break;
    const loudness = n === 1 ? fundamental : 1 / n;
    const fade = decay / n ** 0.7;
    const step = (2 * Math.PI * partialHz) / sampleRate;
    for (let i = 0; i < length; i++) {
      samples[i]! += loudness * Math.exp(-i / sampleRate / fade) * Math.sin(step * i);
    }
  }

  // A few milliseconds to come in, so the start does not click.
  const attack = Math.min(length, Math.round(0.004 * sampleRate));
  for (let i = 0; i < attack; i++) samples[i]! *= i / attack;

  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(samples[i]!));
  if (peak > 0) for (let i = 0; i < length; i++) samples[i]! *= 0.9 / peak;
  return samples;
}
