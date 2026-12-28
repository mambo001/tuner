import { expect, test } from "bun:test";

import { Steady } from "./steady.ts";

test("a note is only called in tune after it has stayed close for half a second", () => {
  const steady = new Steady();
  expect(steady.push(2, 0)).toEqual({ cents: 2, close: true, inTune: false });
  expect(steady.push(1, 250).inTune).toBe(false);
  expect(steady.push(1, 499).inTune).toBe(false);
  expect(steady.push(1, 500).inTune).toBe(true);
});

test("one wild reading neither moves the needle nor starts the count again", () => {
  const steady = new Steady();
  steady.push(1, 0);
  steady.push(2, 50);
  steady.push(1, 100);
  const jumped = steady.push(48, 150);
  expect(jumped.cents).toBe(2);
  expect(jumped.close).toBe(true);
  // The count that began at 0 runs on, so half a second after that it is in tune.
  let last = jumped;
  for (let now = 200; now <= 500; now += 50) last = steady.push(1, now);
  expect(last.inTune).toBe(true);
});

test("drifting out of tune starts the count again", () => {
  const steady = new Steady();
  for (let now = 0; now <= 400; now += 50) steady.push(0, now);
  // Three readings out of five have to be off before the middle one is.
  steady.push(-20, 450);
  steady.push(-20, 500);
  const off = steady.push(-20, 550);
  expect(off).toEqual({ cents: -20, close: false, inTune: false });
  for (let now = 600; now <= 700; now += 50) steady.push(0, now);
  // Close again from 700 on, so in tune from 1200.
  let last = steady.push(0, 750);
  expect(last.close).toBe(true);
  for (let now = 800; now <= 1150; now += 50) last = steady.push(0, now);
  expect(last.inTune).toBe(false);
  expect(steady.push(0, 1200).inTune).toBe(true);
});

test("the edge of the tolerance is still in tune and just past it is not", () => {
  expect(new Steady().push(5, 0).close).toBe(true);
  expect(new Steady().push(-5, 0).close).toBe(true);
  expect(new Steady().push(5.1, 0).close).toBe(false);
});

test("after a silence the old readings are forgotten", () => {
  const steady = new Steady();
  for (let now = 0; now <= 600; now += 50) steady.push(0, now);
  expect(steady.push(0, 650).inTune).toBe(true);
  // The next pluck, a second later, starts from nothing.
  const next = steady.push(-30, 1700);
  expect(next).toEqual({ cents: -30, close: false, inTune: false });
});

test("a short drop-out does not start the count again", () => {
  const steady = new Steady();
  steady.push(0, 0);
  steady.push(0, 100);
  // 250 ms without a reading, under the 300 that count as silence.
  expect(steady.push(0, 350).inTune).toBe(false);
  expect(steady.push(0, 500).inTune).toBe(true);
});

test("reset forgets a held note", () => {
  const steady = new Steady();
  for (let now = 0; now <= 600; now += 50) steady.push(0, now);
  steady.reset();
  expect(steady.push(0, 650).inTune).toBe(false);
});

test("a note on the edge of the tolerance does not flip in and out", () => {
  const steady = new Steady({ window: 1 });
  // As measured on a real ukulele string sitting five cents sharp.
  const wobble = [5.0, 5.2, 5.0, 5.3, 4.9, 5.1, 5.4, 5.0, 5.2, 4.8, 5.3, 5.1];
  const close = wobble.map((cents, index) => steady.push(cents, index * 50).close);
  expect(close).toEqual(Array(12).fill(true));
  expect(steady.push(5.2, 600).inTune).toBe(true);

  // Further out than the slack, it is no longer in tune, and has to come all the way back.
  expect(steady.push(7, 650).close).toBe(false);
  expect(steady.push(6, 700).close).toBe(false);
  expect(steady.push(5, 750).close).toBe(true);
});
