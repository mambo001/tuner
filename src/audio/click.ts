import type { Accent } from "../lib/metronome.ts";

const PITCH: Record<Accent, number> = { strong: 1760, light: 1320, none: 1100 };
const LEVEL: Record<Accent, number> = { strong: 0.9, light: 0.6, none: 0.45 };

/** Puts one short click on the audio clock at `time`. */
export function scheduleClick(ctx: AudioContext, time: number, accent: Accent): void {
  const oscillator = ctx.createOscillator();
  oscillator.frequency.value = PITCH[accent];
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(LEVEL[accent], time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(time);
  oscillator.stop(time + 0.06);
}
