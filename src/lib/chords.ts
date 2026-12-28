import { instrumentById, tuningById } from "./tunings.ts";

export type ChordInstrument = "guitar" | "ukulele";

/** The twelve roots, written the way song sheets usually write them. */
export const ROOTS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"] as const;
export type Root = (typeof ROOTS)[number];

export interface ChordType {
  id: string;
  /** What follows the root in the chord's name: "m7" in Am7. */
  suffix: string;
  name: string;
  /** The notes of the chord, in semitones above its root. */
  formula: readonly number[];
}

export const CHORD_TYPES: readonly ChordType[] = [
  { id: "major", suffix: "", name: "Major", formula: [0, 4, 7] },
  { id: "minor", suffix: "m", name: "Minor", formula: [0, 3, 7] },
  { id: "7", suffix: "7", name: "Seventh", formula: [0, 4, 7, 10] },
  { id: "m7", suffix: "m7", name: "Minor seventh", formula: [0, 3, 7, 10] },
  { id: "maj7", suffix: "maj7", name: "Major seventh", formula: [0, 4, 7, 11] },
];

/**
 * Where the fingers go: one character per string, in the order the strings
 * lie on the instrument. A digit is the fret, 0 an open string, x a string
 * that is not played. Roots run from C to B, as in ROOTS.
 */
const SHAPES: Record<ChordInstrument, Record<string, readonly string[]>> = {
  guitar: {
    major: ["x32010", "x46664", "xx0232", "x68886", "022100", "133211", "244322", "320003", "466544", "x02220", "x13331", "x24442"],
    minor: ["x35543", "x46654", "xx0231", "x68876", "022000", "133111", "244222", "355333", "466444", "x02210", "x13321", "x24432"],
    "7": ["x32310", "x46464", "xx0212", "x68686", "020100", "131211", "242322", "320001", "464544", "x02020", "x13131", "x21202"],
    m7: ["x35343", "x46454", "xx0211", "x68676", "020000", "131111", "242222", "353333", "464444", "x02010", "x13121", "x24232"],
    maj7: ["x32000", "x46564", "xx0222", "x68786", "021100", "xx3210", "2x332x", "320002", "4x554x", "x02120", "x13231", "x24342"],
  },
  ukulele: {
    major: ["0003", "1114", "2220", "0331", "4442", "2010", "3121", "0232", "5343", "2100", "3211", "4322"],
    minor: ["0333", "1104", "2210", "3321", "0432", "1013", "2120", "0231", "4342", "2000", "3111", "4222"],
    "7": ["0001", "1112", "2223", "3334", "1202", "2310", "3424", "0212", "1323", "0100", "1211", "2322"],
    m7: ["3333", "1102", "2213", "3324", "0202", "1313", "2424", "0211", "1322", "0000", "1111", "2222"],
    maj7: ["0002", "1113", "2224", "3335", "1302", "2413", "3524", "0222", "1333", "1100", "3210", "3322"],
  },
};

export interface Chord {
  name: string;
  /** One per string: the fret, 0 for open, null for a string left out. */
  frets: readonly (number | null)[];
  /** The note number each played string sounds, null for one left out. */
  notes: readonly (number | null)[];
}

/** The open strings the shapes are written for: standard tuning. */
export function openStrings(instrument: ChordInstrument): readonly number[] {
  return tuningById(instrumentById(instrument), "standard")!.strings;
}

export function chord(instrument: ChordInstrument, root: Root, typeId: string): Chord {
  const type = CHORD_TYPES.find((candidate) => candidate.id === typeId) ?? CHORD_TYPES[0]!;
  const shape = SHAPES[instrument][type.id]![ROOTS.indexOf(root)]!;
  const open = openStrings(instrument);
  const frets = [...shape].map((mark) => (mark === "x" ? null : Number(mark)));
  return {
    name: root + type.suffix,
    frets,
    notes: frets.map((fret, string) => (fret === null ? null : open[string]! + fret)),
  };
}

/**
 * The stretch of frets a diagram has to show: from the nut when the shape
 * reaches no further than `span` frets, otherwise from its lowest finger.
 */
export function fretWindow(frets: readonly (number | null)[], span = 4): { first: number; last: number } {
  const fingered = frets.filter((fret): fret is number => fret !== null && fret > 0);
  const highest = Math.max(0, ...fingered);
  if (highest <= span) return { first: 1, last: span };
  const lowest = Math.min(...fingered);
  return { first: lowest, last: Math.max(highest, lowest + span - 1) };
}
