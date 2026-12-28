import { expect, test } from "bun:test";

import { centsBetween, midiToHz } from "./notes.ts";
import { detectPitch } from "./pitch.ts";
import { pluck } from "./pluck.ts";
import { INSTRUMENTS } from "./tunings.ts";

/** What the app hands to the detector: 4096 samples. */
const FRAME = 4096;
const RATES = [44_100, 48_000];

/** Every string of every tuning, once. */
const STRINGS = [
  ...new Set(INSTRUMENTS.flatMap((instrument) => instrument.tunings.flatMap((tuning) => tuning.strings))),
].sort((a, b) => a - b);

/** A frame from a little way into the note, as the app would catch it. */
function frame(samples: Float32Array, sampleRate: number, startSeconds = 0.1): Float32Array {
  const start = Math.round(startSeconds * sampleRate);
  return samples.subarray(start, start + FRAME);
}

function sine(hz: number, sampleRate: number, level = 0.5): Float32Array {
  const samples = new Float32Array(FRAME);
  for (let i = 0; i < FRAME; i++) samples[i] = level * Math.sin((2 * Math.PI * hz * i) / sampleRate);
  return samples;
}

function offBy(detected: number, expected: number): number {
  return Math.abs(centsBetween(detected, expected));
}

test("there are strings from a guitar's dropped D up to a ukulele's high B", () => {
  expect(STRINGS[0]).toBe(38);
  expect(STRINGS.at(-1)).toBe(71);
});

test("a pure tone is found within a cent, for every string", () => {
  for (const rate of RATES) {
    for (const midi of STRINGS) {
      const hz = midiToHz(midi);
      const pitch = detectPitch(sine(hz, rate), rate);
      expect(pitch).not.toBeNull();
      expect(offBy(pitch!.hz, hz)).toBeLessThan(1);
    }
  }
});

test("a plucked string with its overtones is found within two cents", () => {
  for (const rate of RATES) {
    for (const midi of STRINGS) {
      const hz = midiToHz(midi);
      const pitch = detectPitch(frame(pluck(hz, rate, 0.4), rate), rate);
      expect(pitch).not.toBeNull();
      expect(offBy(pitch!.hz, hz)).toBeLessThan(2);
    }
  }
});

test("a string whose overtone is five times louder is not read an octave up", () => {
  for (const rate of RATES) {
    for (const midi of STRINGS) {
      const hz = midiToHz(midi);
      const weak = pluck(hz, rate, 0.4, { fundamental: 0.2 });
      const pitch = detectPitch(frame(weak, rate), rate);
      expect(pitch).not.toBeNull();
      expect(offBy(pitch!.hz, hz)).toBeLessThan(2);
    }
  }
});

test("a stiff steel string is still found within five cents", () => {
  for (const midi of STRINGS) {
    const hz = midiToHz(midi);
    const stiff = pluck(hz, 48_000, 0.4, { stiffness: 0.0001 });
    const pitch = detectPitch(frame(stiff, 48_000), 48_000);
    expect(pitch).not.toBeNull();
    expect(offBy(pitch!.hz, hz)).toBeLessThan(5);
  }
});

test("how far a string is out of tune comes through to the cent", () => {
  for (const cents of [-45, -12, -3, 3, 12, 45]) {
    const target = midiToHz(45);
    const hz = target * 2 ** (cents / 1200);
    const pitch = detectPitch(frame(pluck(hz, 48_000, 0.4), 48_000), 48_000);
    expect(centsBetween(pitch!.hz, target)).toBeCloseTo(cents, 0);
  }
});

test("a quiet note is found as well as a loud one", () => {
  const hz = midiToHz(40);
  const quiet = pluck(hz, 48_000, 0.4).map((sample) => sample * 0.05);
  expect(offBy(detectPitch(frame(quiet, 48_000), 48_000)!.hz, hz)).toBeLessThan(2);
});

test("a note is still found with some room noise under it", () => {
  let seed = 7;
  const noise = () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    return seed / 1_073_741_824 - 1;
  };
  for (const midi of [40, 45, 55, 64, 69]) {
    const hz = midiToHz(midi);
    const noisy = frame(pluck(hz, 48_000, 0.4), 48_000).map((sample) => sample + 0.05 * noise());
    const pitch = detectPitch(noisy, 48_000);
    expect(pitch).not.toBeNull();
    expect(offBy(pitch!.hz, hz)).toBeLessThan(3);
  }
});

test("a bass guitar's low E is within reach for chromatic mode", () => {
  const hz = midiToHz(28);
  expect(offBy(detectPitch(frame(pluck(hz, 48_000, 0.4), 48_000), 48_000)!.hz, hz)).toBeLessThan(3);
});

test("silence gives no pitch", () => {
  expect(detectPitch(new Float32Array(FRAME), 48_000)).toBeNull();
  expect(detectPitch(sine(110, 48_000, 0.001), 48_000)).toBeNull();
});

test("noise gives no pitch", () => {
  let seed = 42;
  const samples = new Float32Array(FRAME);
  for (let i = 0; i < FRAME; i++) {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    samples[i] = (seed / 1_073_741_824 - 1) * 0.5;
  }
  expect(detectPitch(samples, 48_000)).toBeNull();
});

test("one frame is worked out fast enough to keep up with the screen", () => {
  const samples = frame(pluck(82.41, 48_000, 0.4), 48_000);
  const started = performance.now();
  for (let i = 0; i < 20; i++) detectPitch(samples, 48_000);
  // 60 frames a second leaves 16 ms each; a phone is a few times slower than this machine.
  expect((performance.now() - started) / 20).toBeLessThan(8);
});
