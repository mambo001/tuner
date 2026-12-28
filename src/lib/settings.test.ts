import { expect, test } from "bun:test";

import { DEFAULT_SETTINGS, parseSettings, type Settings } from "./settings.ts";

test("nothing stored gives the defaults", () => {
  expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
});

test("what was saved comes back the same", () => {
  const saved: Settings = {
    instrument: "ukulele",
    tunings: { guitar: "drop-d", ukulele: "low-g" },
    a4: 442,
    vibrate: false,
    bpm: 72,
    meter: "6/8",
    chordInstrument: "ukulele",
  };
  expect(parseSettings(JSON.stringify(saved))).toEqual(saved);
});

test("damaged or foreign data gives the defaults", () => {
  for (const stored of ["", "not json", "null", "42", "[]", '"guitar"']) {
    expect(parseSettings(stored)).toEqual(DEFAULT_SETTINGS);
  }
});

test("each wrong value falls back by itself and the rest is kept", () => {
  const parsed = parseSettings(
    JSON.stringify({
      instrument: "banjo",
      tunings: { guitar: "nope", ukulele: "baritone", banjo: "standard" },
      a4: "loud",
      vibrate: "yes",
      bpm: 72,
      meter: "7/8",
      chordInstrument: "harp",
    }),
  );
  expect(parsed).toEqual({ ...DEFAULT_SETTINGS, tunings: { ukulele: "baritone" }, bpm: 72 });
});

test("numbers out of range are brought back into it", () => {
  expect(parseSettings(JSON.stringify({ a4: 415, bpm: 1000 }))).toMatchObject({ a4: 430, bpm: 240 });
  expect(parseSettings(JSON.stringify({ a4: 466.2, bpm: 3 }))).toMatchObject({ a4: 450, bpm: 40 });
  expect(parseSettings(JSON.stringify({ a4: 441.6 })).a4).toBe(442);
});
