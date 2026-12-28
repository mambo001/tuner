import { expect, test } from "bun:test";

import { clampBpm, clicksUntil, meterById, tapTempo, type Position } from "./metronome.ts";

const start: Position = { nextTime: 10, nextBeat: 0 };

test("at 120 a minute the clicks are half a second apart", () => {
  const { clicks, position } = clicksUntil(start, 120, meterById("4/4"), 12);
  expect(clicks.map((click) => click.time)).toEqual([10, 10.5, 11, 11.5]);
  expect(position).toEqual({ nextTime: 12, nextBeat: 0 });
});

test("the first beat of every bar is accented", () => {
  const { clicks } = clicksUntil(start, 60, meterById("3/4"), 17);
  expect(clicks.map((click) => click.beat)).toEqual([0, 1, 2, 0, 1, 2, 0]);
  expect(clicks.map((click) => click.accent)).toEqual([
    "strong", "none", "none", "strong", "none", "none", "strong",
  ]);
});

test("6/8 leans lightly on its fourth beat", () => {
  const { clicks } = clicksUntil(start, 60, meterById("6/8"), 16);
  expect(clicks.map((click) => click.accent)).toEqual([
    "strong", "none", "none", "light", "none", "none",
  ]);
});

test("calling it in small steps gives the same clicks as in one go", () => {
  const meter = meterById("4/4");
  const whole = clicksUntil(start, 97, meter, 40).clicks;

  const pieces = [];
  let position = start;
  for (let until = 10.1; until < 40.05; until += 0.025) {
    const step = clicksUntil(position, 97, meter, Math.min(until, 40));
    pieces.push(...step.clicks);
    position = step.position;
  }
  expect(pieces).toEqual(whole);
  // No click is given twice or skipped over a long run.
  expect(whole).toHaveLength(Math.ceil((30 * 97) / 60));
});

test("a minute at any tempo has that many clicks, without drifting", () => {
  for (const bpm of [40, 60, 97, 133, 240]) {
    // Up to just short of the minute, where the next bar's first click falls.
    const { clicks } = clicksUntil({ nextTime: 0, nextBeat: 0 }, bpm, meterById("4/4"), 59.999);
    expect(clicks).toHaveLength(bpm);
    expect(clicks.at(-1)!.time).toBeCloseTo(60 - 60 / bpm, 6);
  }
});

test("a new tempo takes hold from the next click on", () => {
  const meter = meterById("4/4");
  const first = clicksUntil(start, 60, meter, 11.5);
  expect(first.clicks.map((click) => click.time)).toEqual([10, 11]);
  const second = clicksUntil(first.position, 120, meter, 13.2);
  expect(second.clicks.map((click) => click.time)).toEqual([12, 12.5, 13]);
  expect(second.clicks.map((click) => click.beat)).toEqual([2, 3, 0]);
});

test("nothing is due before the next click", () => {
  expect(clicksUntil(start, 120, meterById("4/4"), 9.9).clicks).toEqual([]);
});

test("the tempo stays between 40 and 240 and is a whole number", () => {
  expect(clampBpm(12)).toBe(40);
  expect(clampBpm(999)).toBe(240);
  expect(clampBpm(99.6)).toBe(100);
  expect(clampBpm(Number.NaN)).toBe(100);
});

test("an unknown time signature falls back to 4/4", () => {
  expect(meterById("7/8").id).toBe("4/4");
});

test("taps set the tempo from the time between them", () => {
  expect(tapTempo([])).toBeNull();
  expect(tapTempo([1000])).toBeNull();
  expect(tapTempo([1000, 1500])).toBe(120);
  expect(tapTempo([0, 600, 1200, 1800])).toBe(100);
  // Slightly uneven taps average out.
  expect(tapTempo([0, 490, 1010, 1500])).toBe(120);
});

test("taps after a long pause start afresh", () => {
  expect(tapTempo([0, 500, 1000, 9000])).toBeNull();
  expect(tapTempo([0, 500, 1000, 9000, 10_000])).toBe(60);
});

test("tapping faster or slower than the dial allows stops at its ends", () => {
  expect(tapTempo([0, 100, 200])).toBe(240);
  expect(tapTempo([0, 1900, 3800])).toBe(40);
});
