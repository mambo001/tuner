import { expect, test } from "bun:test";

import { midiToHz, noteName } from "./notes.ts";
import { INSTRUMENTS, instrumentById, nearestString, tuningById } from "./tunings.ts";

const spelled = (instrument: "guitar" | "ukulele", tuning: string) => {
  const found = tuningById(instrumentById(instrument), tuning)!;
  return found.strings.map((midi) => noteName(midi, found.spelling)).join(" ");
};

test("every tuning spells the notes it is known by", () => {
  expect(spelled("guitar", "standard")).toBe("E A D G B E");
  expect(spelled("guitar", "drop-d")).toBe("D A D G B E");
  expect(spelled("guitar", "half-step-down")).toBe("E♭ A♭ D♭ G♭ B♭ E♭");
  expect(spelled("guitar", "dadgad")).toBe("D A D G A D");
  expect(spelled("guitar", "open-g")).toBe("D G D G B D");
  expect(spelled("ukulele", "standard")).toBe("G C E A");
  expect(spelled("ukulele", "low-g")).toBe("G C E A");
  expect(spelled("ukulele", "baritone")).toBe("D G B E");
  expect(spelled("ukulele", "d-tuning")).toBe("A D F♯ B");
});

test("a guitar has six strings and a ukulele four, in every tuning", () => {
  for (const tuning of instrumentById("guitar").tunings) expect(tuning.strings).toHaveLength(6);
  for (const tuning of instrumentById("ukulele").tunings) expect(tuning.strings).toHaveLength(4);
});

test("a ukulele's standard G string is higher than its C, and low G is an octave down", () => {
  const standard = tuningById(instrumentById("ukulele"), "standard")!;
  const lowG = tuningById(instrumentById("ukulele"), "low-g")!;
  expect(standard.strings[0]!).toBeGreaterThan(standard.strings[1]!);
  expect(standard.strings[0]! - lowG.strings[0]!).toBe(12);
});

test("tuning ids are unique within an instrument", () => {
  for (const instrument of INSTRUMENTS) {
    const ids = instrument.tunings.map((tuning) => tuning.id);
    expect(new Set(ids).size).toBe(ids.length);
  }
});

test("an unknown tuning falls back to the instrument's first", () => {
  expect(tuningById(instrumentById("guitar"), "nope")!.id).toBe("standard");
  expect(tuningById(instrumentById("chromatic"), "standard")).toBeUndefined();
});

test("a pitch belongs to the string it is nearest to", () => {
  const strings = tuningById(instrumentById("guitar"), "standard")!.strings;
  strings.forEach((midi, index) => {
    expect(nearestString(midiToHz(midi), strings, 440)).toBe(index);
    // Still that string when 40 cents off either way.
    expect(nearestString(midiToHz(midi) * 2 ** (40 / 1200), strings, 440)).toBe(index);
    expect(nearestString(midiToHz(midi) * 2 ** (-40 / 1200), strings, 440)).toBe(index);
  });
  // A slack A string, two semitones low, is still nearer to A than to E.
  expect(nearestString(midiToHz(43), strings, 440)).toBe(1);
});
