import { expect, test } from "bun:test";

import { CHORD_TYPES, ROOTS, chord, fretWindow, openStrings, type ChordInstrument } from "./chords.ts";

const INSTRUMENTS: ChordInstrument[] = ["guitar", "ukulele"];

/** Which of the twelve notes a chord sounds, as semitones above its root. */
function soundedAboveRoot(instrument: ChordInstrument, rootIndex: number, typeId: string): number[] {
  const { notes } = chord(instrument, ROOTS[rootIndex]!, typeId);
  const steps = notes
    .filter((note): note is number => note !== null)
    .map((note) => (((note - rootIndex) % 12) + 12) % 12);
  return [...new Set(steps)].sort((a, b) => a - b);
}

/**
 * The two everyday shapes that leave out the fifth, which a seventh chord can
 * do without: the root, the third and the seventh say which chord it is.
 */
const WITHOUT_FIFTH = ["guitar C7", "ukulele F7"];

test("every shape sounds exactly the notes of its chord", () => {
  const withoutFifth: string[] = [];
  for (const instrument of INSTRUMENTS) {
    for (const type of CHORD_TYPES) {
      ROOTS.forEach((root, rootIndex) => {
        const label = `${instrument} ${root}${type.suffix}`;
        const sounded = soundedAboveRoot(instrument, rootIndex, type.id);
        if (!sounded.includes(7)) {
          withoutFifth.push(label);
          sounded.push(7);
          sounded.sort((a, b) => a - b);
        }
        expect({ chord: label, sounded }).toEqual({ chord: label, sounded: [...type.formula] });
      });
    }
  }
  expect(withoutFifth).toEqual(WITHOUT_FIFTH);
});

test("on a guitar the lowest string played is the chord's root", () => {
  for (const type of CHORD_TYPES) {
    ROOTS.forEach((root, rootIndex) => {
      const lowest = Math.min(...chord("guitar", root, type.id).notes.filter((note) => note !== null));
      expect({ chord: root + type.suffix, bass: lowest % 12 }).toEqual({
        chord: root + type.suffix,
        bass: rootIndex,
      });
    });
  }
});

test("a shape has one mark per string and no stretch a hand cannot make", () => {
  for (const instrument of INSTRUMENTS) {
    for (const type of CHORD_TYPES) {
      for (const root of ROOTS) {
        const { frets } = chord(instrument, root, type.id);
        expect(frets).toHaveLength(openStrings(instrument).length);
        const fingered = frets.filter((fret): fret is number => fret !== null && fret > 0);
        if (fingered.length > 0) {
          expect(Math.max(...fingered) - Math.min(...fingered)).toBeLessThanOrEqual(3);
        }
        // At least three strings ring.
        expect(frets.filter((fret) => fret !== null).length).toBeGreaterThanOrEqual(3);
      }
    }
  }
});

test("a ukulele chord uses all four strings", () => {
  for (const type of CHORD_TYPES) {
    for (const root of ROOTS) {
      expect(chord("ukulele", root, type.id).frets).not.toContain(null);
    }
  }
});

test("chords are named by root and type", () => {
  expect(chord("guitar", "C", "major").name).toBe("C");
  expect(chord("guitar", "A", "m7").name).toBe("Am7");
  expect(chord("ukulele", "B♭", "maj7").name).toBe("B♭maj7");
  expect(chord("ukulele", "F♯", "minor").name).toBe("F♯m");
});

test("a few well-known shapes are the ones everyone learns", () => {
  expect(chord("guitar", "G", "major").frets).toEqual([3, 2, 0, 0, 0, 3]);
  expect(chord("guitar", "D", "major").frets).toEqual([null, null, 0, 2, 3, 2]);
  expect(chord("guitar", "E", "minor").frets).toEqual([0, 2, 2, 0, 0, 0]);
  expect(chord("ukulele", "C", "major").frets).toEqual([0, 0, 0, 3]);
  expect(chord("ukulele", "G", "major").frets).toEqual([0, 2, 3, 2]);
  expect(chord("ukulele", "A", "minor").frets).toEqual([2, 0, 0, 0]);
});

test("a diagram starts at the nut for open shapes and moves up for high ones", () => {
  expect(fretWindow([null, 3, 2, 0, 1, 0])).toEqual({ first: 1, last: 4 });
  expect(fretWindow([0, 0, 0, 0])).toEqual({ first: 1, last: 4 });
  expect(fretWindow([null, 6, 8, 8, 8, 6])).toEqual({ first: 6, last: 9 });
  expect(fretWindow([5, 3, 4, 3])).toEqual({ first: 3, last: 6 });
});
