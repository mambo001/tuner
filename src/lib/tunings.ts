import { centsBetween, midiToHz, type Spelling } from "./notes.ts";

export type InstrumentId = "guitar" | "ukulele" | "chromatic";

export interface Tuning {
  id: string;
  name: string;
  /**
   * One note number per string, in the order the strings lie on the
   * instrument, from the one nearest the player's chin when it is held.
   */
  strings: readonly number[];
  /** How the notes of this tuning are written. Sharps unless it says flat. */
  spelling?: Spelling;
}

export interface Instrument {
  id: InstrumentId;
  name: string;
  /** Empty for chromatic, which follows any note. */
  tunings: readonly Tuning[];
}

export const INSTRUMENTS: readonly Instrument[] = [
  {
    id: "guitar",
    name: "Guitar",
    tunings: [
      { id: "standard", name: "Standard", strings: [40, 45, 50, 55, 59, 64] },
      { id: "drop-d", name: "Drop D", strings: [38, 45, 50, 55, 59, 64] },
      {
        id: "half-step-down",
        name: "Half step down",
        strings: [39, 44, 49, 54, 58, 63],
        spelling: "flat",
      },
      { id: "dadgad", name: "DADGAD", strings: [38, 45, 50, 55, 57, 62] },
      { id: "open-g", name: "Open G", strings: [38, 43, 50, 55, 59, 62] },
    ],
  },
  {
    id: "ukulele",
    name: "Ukulele",
    tunings: [
      // The G string is the high one here: higher than the C next to it.
      { id: "standard", name: "Standard", strings: [67, 60, 64, 69] },
      { id: "low-g", name: "Low G", strings: [55, 60, 64, 69] },
      { id: "baritone", name: "Baritone", strings: [50, 55, 59, 64] },
      { id: "d-tuning", name: "D tuning", strings: [69, 62, 66, 71] },
    ],
  },
  { id: "chromatic", name: "Chromatic", tunings: [] },
];

export function instrumentById(id: InstrumentId): Instrument {
  return INSTRUMENTS.find((instrument) => instrument.id === id)!;
}

/** The tuning with that id, or the instrument's first when there is none. */
export function tuningById(instrument: Instrument, id: string | undefined): Tuning | undefined {
  return instrument.tunings.find((tuning) => tuning.id === id) ?? instrument.tunings[0];
}

/** Which string a pitch most likely belongs to: the one it is nearest to. */
export function nearestString(hz: number, strings: readonly number[], a4: number): number {
  let best = 0;
  let bestDistance = Infinity;
  strings.forEach((midi, index) => {
    const distance = Math.abs(centsBetween(hz, midiToHz(midi, a4)));
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}
