import { expect, test } from "bun:test";

import { centsBetween, hzToMidi, midiToHz, nearestNote, noteName, noteOctave } from "./notes.ts";

test("the open strings of a guitar have their textbook frequencies", () => {
  const strings: [number, number][] = [
    [40, 82.41],
    [45, 110.0],
    [50, 146.83],
    [55, 196.0],
    [59, 246.94],
    [64, 329.63],
  ];
  for (const [midi, hz] of strings) expect(midiToHz(midi)).toBeCloseTo(hz, 2);
});

test("a frequency goes to its note number and back", () => {
  for (let midi = 28; midi <= 88; midi++) {
    expect(hzToMidi(midiToHz(midi))).toBeCloseTo(midi, 9);
  }
});

test("a note follows a moved A4", () => {
  expect(midiToHz(69, 432)).toBe(432);
  expect(hzToMidi(432, 432)).toBe(69);
  expect(nearestNote(432, 432)).toEqual({ midi: 69, cents: 0 });
});

test("cents are negative when flat and a semitone is 100 of them", () => {
  expect(centsBetween(midiToHz(46), midiToHz(45))).toBeCloseTo(100, 9);
  expect(centsBetween(109, 110)).toBeLessThan(0);
  expect(centsBetween(110, 110)).toBe(0);
});

test("the nearest note says how far off the pitch is", () => {
  const flat = nearestNote(midiToHz(45) * 2 ** (-12 / 1200));
  expect(flat.midi).toBe(45);
  expect(flat.cents).toBeCloseTo(-12, 6);

  const sharp = nearestNote(midiToHz(64) * 2 ** (40 / 1200));
  expect(sharp.midi).toBe(64);
  expect(sharp.cents).toBeCloseTo(40, 6);
});

test("notes are named with sharps or flats, and with their octave", () => {
  expect(noteName(40)).toBe("E");
  expect(noteName(39)).toBe("D♯");
  expect(noteName(39, "flat")).toBe("E♭");
  expect(noteOctave(40)).toBe(2);
  expect(noteOctave(60)).toBe(4);
  expect(noteOctave(59)).toBe(3);
});
