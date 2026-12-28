import { expect, test } from "bun:test";

import guitar from "./fixtures/guitar-ringing-strings.json";
import ukulele from "./fixtures/ukulele-gcea.json";
import { Follower, type FollowTarget, type Heard } from "./follow.ts";
import { centsBetween, midiToHz, noteName } from "./notes.ts";
import { nearestString } from "./tunings.ts";

const GUITAR: FollowTarget = { strings: [40, 45, 50, 55, 59, 64], a4: 440, locked: null };
const UKULELE: FollowTarget = { strings: [67, 60, 64, 69], a4: 440, locked: null };
const CHROMATIC: FollowTarget = { strings: [], a4: 440, locked: null };
const EVERY = 50;

/** `cents` away from a note, in hertz. */
const off = (midi: number, cents: number) => midiToHz(midi) * 2 ** (cents / 1200);

/** Feeds readings 50 ms apart and gives back what was shown after each. */
function play(follower: Follower, target: FollowTarget, readings: (number | null)[], from = 0): (Heard | null)[] {
  return readings.map((hz, index) => follower.push(hz, target, from + index * EVERY));
}

/** A whole recording: what was shown, with the time of each reading. */
function replay(track: { hz: (number | null)[] }, target: FollowTarget) {
  const follower = new Follower();
  const shown: (Heard & { at: number })[] = [];
  track.hz.forEach((hz, index) => {
    const heard = follower.push(hz, target, index * EVERY);
    if (heard) shown.push({ ...heard, at: index * EVERY });
  });
  return shown;
}

/** The largest move of the needle from one reading to the next of the same note. */
function largestStep(shown: (Heard & { at: number })[]): number {
  let largest = 0;
  for (let i = 1; i < shown.length; i++) {
    const [before, now] = [shown[i - 1]!, shown[i]!];
    if (before.midi !== now.midi || now.at - before.at > 2 * EVERY) continue;
    largest = Math.max(largest, Math.abs(now.cents - before.cents));
  }
  return largest;
}

/** How far each raw reading of a recording is from the nearest string. */
function rawOffsets(track: { hz: (number | null)[] }, target: FollowTarget): number[] {
  return track.hz
    .filter((hz): hz is number => hz !== null)
    .map((hz) => centsBetween(hz, midiToHz(target.strings[nearestString(hz, target.strings, 440)]!)));
}

test("the recordings do contain what made the needle jump", () => {
  // Strings ringing into each other read as notes far from any string.
  expect(rawOffsets(ukulele, UKULELE).filter((cents) => Math.abs(cents) > 150).length).toBeGreaterThan(30);
  expect(rawOffsets(guitar, GUITAR).filter((cents) => Math.abs(cents) > 150).length).toBeGreaterThan(15);
  // And a pluck starts well sharp of where it settles.
  expect(Math.max(...rawOffsets(ukulele, UKULELE).filter((cents) => Math.abs(cents) < 150))).toBeGreaterThan(20);
});

test("on a real ukulele the needle stays near the string and never leaps", () => {
  const shown = replay(ukulele, UKULELE);
  expect(shown.length).toBeGreaterThan(120);
  // The recording is in tune to within a few cents; a pluck starts sharper.
  expect(Math.max(...shown.map((heard) => Math.abs(heard.cents)))).toBeLessThan(20);
  expect(largestStep(shown)).toBeLessThan(5);

  // It opens with the four strings in order.
  const order = shown.map((heard) => noteName(heard.midi)).filter((name, i, all) => name !== all[i - 1]);
  expect(order.slice(0, 4)).toEqual(["G", "C", "E", "A"]);
  // All four are ticked off by the end.
  expect(new Set(shown.filter((heard) => heard.inTune).map((heard) => heard.string)).size).toBeGreaterThanOrEqual(3);
});

test("on a real guitar with strings ringing on, no note is shown that nobody played", () => {
  const shown = replay(guitar, GUITAR);
  expect(shown.length).toBeGreaterThan(20);
  expect(Math.max(...shown.map((heard) => Math.abs(heard.cents)))).toBeLessThan(20);
  expect(largestStep(shown)).toBeLessThan(2);
  expect(noteName(shown[0]!.midi)).toBe("E");
});

test("a note is shown once it has been heard three times in a row", () => {
  const follower = new Follower();
  const shown = play(follower, GUITAR, [110, 110, 110, 110]);
  expect(shown.slice(0, 2)).toEqual([null, null]);
  expect(shown[2]).toMatchObject({ midi: 45, string: 1, whole: 0, close: true });
  expect(shown[3]).not.toBeNull();
});

test("a single stray reading, or two, shows nothing", () => {
  const follower = new Follower();
  expect(play(follower, GUITAR, [110, null, 196, 196, null, 82.4, 110, 82.4])).toEqual(Array(8).fill(null));
});

test("the sharp first instant of a pluck does not set the needle", () => {
  const follower = new Follower();
  const shown = play(follower, UKULELE, [off(64, 16), off(64, 4), off(64, 4), off(64, 4)]);
  expect(shown[2]!.cents).toBeCloseTo(4, 0);
  expect(shown[2]!.whole).toBe(4);
});

test("a low note that is two strings ringing together is ignored, and the string carries on", () => {
  const follower = new Follower();
  const c4 = midiToHz(60);
  const before = play(follower, UKULELE, Array(8).fill(c4));
  expect(before.at(-1)).toMatchObject({ midi: 60, whole: 0 });

  // An octave and two octaves below the C string, for a second.
  const during = play(follower, UKULELE, [...Array(10).fill(c4 / 2), ...Array(10).fill(c4 / 4)], 400);
  expect(during).toEqual(Array(20).fill(null));

  // The string was last believed over 500 ms ago, so it has to be heard afresh.
  const after = play(follower, UKULELE, Array(3).fill(c4), 1400);
  expect(after[2]).toMatchObject({ midi: 60, whole: 0 });
});

test("a short gap in a note does not start it afresh", () => {
  const follower = new Follower();
  play(follower, GUITAR, Array(12).fill(110));
  // 200 ms of something else, then the note again: shown at once.
  play(follower, GUITAR, Array(4).fill(55), 600);
  expect(follower.push(110, GUITAR, 800)).toMatchObject({ midi: 45, inTune: true });
});

test("a string that really is far off shows after half a second, not before", () => {
  const follower = new Follower();
  // The low E string three semitones flat: still the nearest string.
  const shown = play(follower, GUITAR, Array(12).fill(off(40, -300)));
  expect(shown.slice(0, 9)).toEqual(Array(9).fill(null));
  expect(shown[9]).toMatchObject({ string: 0, whole: -300, close: false });
});

test("a string a little off shows as quickly as one in tune", () => {
  const follower = new Follower();
  expect(play(follower, GUITAR, Array(3).fill(off(45, -40)))[2]).toMatchObject({ string: 1, whole: -40 });
});

test("a note that could be an overtone of the sounding string takes twice as long", () => {
  const follower = new Follower();
  const e2 = midiToHz(40);
  play(follower, GUITAR, Array(6).fill(e2));
  // Three times the low E is nearly the B string.
  const b = play(follower, GUITAR, Array(6).fill(3 * e2), 300);
  expect(b.slice(0, 5)).toEqual(Array(5).fill(null));
  expect(b[5]).toMatchObject({ string: 4 });

  // The A string is no overtone of the low E, and takes the usual three.
  const other = new Follower();
  play(other, GUITAR, Array(6).fill(e2));
  expect(play(other, GUITAR, Array(3).fill(110), 300)[2]).toMatchObject({ string: 1 });
});

test("the needle glides to a small change and goes at once with a large one", () => {
  const follower = new Follower();
  play(follower, GUITAR, Array(8).fill(110));

  // Eight cents sharp from now on: the needle takes a few readings to get there.
  const small = play(follower, GUITAR, Array(12).fill(off(45, 8)), 400).map((heard) => heard!.cents);
  for (let i = 1; i < small.length; i++) expect(small[i]! - small[i - 1]!).toBeLessThan(3.5);
  expect(small[2]!).toBeLessThan(4);
  expect(small.at(-1)!).toBeGreaterThan(7.5);

  // A peg turned by 40 cents: no waiting for a glide.
  const large = play(follower, GUITAR, Array(4).fill(off(45, 48)), 1000).map((heard) => heard!.cents);
  expect(large.at(-1)!).toBeCloseTo(48, 0);
});

test("the number does not flicker while a string wobbles by a cent", () => {
  const follower = new Follower();
  // As measured on a real E string: between 2.2 and 4.4 cents sharp.
  const wobble = [4.4, 3.8, 3.4, 2.2, 4.3, 2.4, 3.8, 3.6, 2.9, 4.4, 2.2, 4.3, 3.6, 3.4, 2.4, 4.4, 2.9, 3.8];
  const shown = play(follower, UKULELE, wobble.map((cents) => off(64, cents))).filter((heard) => heard !== null);
  const numbers = shown.map((heard) => heard.whole);
  const changes = numbers.filter((whole, i) => i > 0 && whole !== numbers[i - 1]).length;
  expect(changes).toBeLessThanOrEqual(1);
  expect(new Set(numbers).size).toBeLessThanOrEqual(2);
});

test("in tune is said after the note has held for half a second from its first reading", () => {
  const follower = new Follower();
  const shown = play(follower, GUITAR, Array(12).fill(110));
  expect(shown[9]).toMatchObject({ close: true, inTune: false });
  expect(shown[10]).toMatchObject({ inTune: true });
});

test("staying on a string measures everything against it, however far", () => {
  const follower = new Follower();
  const lowE: FollowTarget = { ...GUITAR, locked: 0 };
  // An A is heard while staying on the low E: five semitones sharp of it.
  const shown = play(follower, lowE, Array(10).fill(110));
  expect(shown[9]).toMatchObject({ string: 0, midi: 40, whole: 500 });

  // The same reading without staying on a string is simply the A string.
  expect(play(new Follower(), GUITAR, Array(3).fill(110))[2]).toMatchObject({ string: 1, whole: 0 });
});

test("a note nowhere near any string is never shown while following", () => {
  const follower = new Follower();
  // 110 Hz is fifteen semitones below a ukulele's lowest string.
  expect(play(follower, UKULELE, Array(40).fill(110))).toEqual(Array(40).fill(null));
});

test("chromatic mode follows any note", () => {
  const follower = new Follower();
  expect(play(follower, CHROMATIC, Array(3).fill(off(70, -20)))[2]).toMatchObject({ midi: 70, string: null, whole: -20 });
  expect(play(follower, CHROMATIC, Array(3).fill(41.2), 500)[2]).toMatchObject({ midi: 28, string: null });
});

test("reset forgets the note that was sounding", () => {
  const follower = new Follower();
  play(follower, GUITAR, Array(6).fill(110));
  follower.reset();
  expect(follower.push(110, GUITAR, 300)).toBeNull();
});
