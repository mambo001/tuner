import { pluck } from "../lib/pluck.ts";

const SECONDS = 2.5;
const buffers = new Map<string, AudioBuffer>();

function bufferFor(ctx: AudioContext, hz: number): AudioBuffer {
  const key = `${ctx.sampleRate}:${hz.toFixed(3)}`;
  let buffer = buffers.get(key);
  if (!buffer) {
    const samples = pluck(hz, ctx.sampleRate, SECONDS, { harmonics: 8, decay: 1.4 });
    buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples);
    buffers.set(key, buffer);
    // A handful of notes is all a session needs; do not keep every one for ever.
    if (buffers.size > 48) buffers.delete(buffers.keys().next().value!);
  }
  return buffer;
}

/** Plays one plucked note, exactly in tune. Returns how long it sounds, in ms. */
export function playNote(ctx: AudioContext, hz: number, when = ctx.currentTime, level = 0.7): number {
  const source = ctx.createBufferSource();
  source.buffer = bufferFor(ctx, hz);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, when);
  // The last tenth of a second fades to nothing, so the end does not click.
  gain.gain.setValueAtTime(level, when + SECONDS - 0.1);
  gain.gain.linearRampToValueAtTime(0, when + SECONDS);
  source.connect(gain).connect(ctx.destination);
  source.start(when);
  return SECONDS * 1000;
}

/** Plays notes one shortly after the other, like a thumb across the strings. */
export function strum(ctx: AudioContext, notes: readonly number[], gap = 0.04): number {
  // Made before the first one starts, so that working them out does not delay the later ones.
  for (const hz of notes) bufferFor(ctx, hz);
  const start = ctx.currentTime + 0.02;
  const level = 0.8 / Math.sqrt(Math.max(1, notes.length));
  notes.forEach((hz, index) => playNote(ctx, hz, start + index * gap, level));
  return (SECONDS + notes.length * gap) * 1000;
}
