/** Concert pitch unless the player sets another. */
export const DEFAULT_A4 = 440;

const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const;
const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"] as const;

export type Spelling = "sharp" | "flat";

/** MIDI numbers name the notes: 69 is the A above middle C, 40 a guitar's low E. */
export function midiToHz(midi: number, a4 = DEFAULT_A4): number {
  return a4 * 2 ** ((midi - 69) / 12);
}

export function hzToMidi(hz: number, a4 = DEFAULT_A4): number {
  return 69 + 12 * Math.log2(hz / a4);
}

/** How far `hz` is from `targetHz`, in hundredths of a semitone. Negative is flat. */
export function centsBetween(hz: number, targetHz: number): number {
  return 1200 * Math.log2(hz / targetHz);
}

/** "E" for 40, or "E♭" for 39 when spelled with flats. */
export function noteName(midi: number, spelling: Spelling = "sharp"): string {
  const names = spelling === "flat" ? FLAT_NAMES : SHARP_NAMES;
  return names[((Math.round(midi) % 12) + 12) % 12]!;
}

/** The octave in scientific pitch notation: 2 for a guitar's low E. */
export function noteOctave(midi: number): number {
  return Math.floor(Math.round(midi) / 12) - 1;
}

export interface NearestNote {
  midi: number;
  cents: number;
}

/** The note of the twelve that `hz` is closest to, and how far off it is. */
export function nearestNote(hz: number, a4 = DEFAULT_A4): NearestNote {
  const exact = hzToMidi(hz, a4);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}
