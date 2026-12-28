import { expect, test } from "@playwright/test";

import { openTab } from "./support/nav";
import {
  advice,
  chooseInstrument,
  chooseTuning,
  hearing,
  meter,
  openTuner,
  picker,
  reading,
  string,
  target,
} from "./support/tuner";

// The browser's microphone hears a guitar's A string, exactly in tune, and
// the microphone was allowed on an earlier visit.
test.use({ permissions: ["microphone"] });

test("a string in tune is found, named and ticked off", async ({ page }) => {
  await openTuner(page);

  await expect(reading(page)).toContainText("A2");
  await expect(advice(page)).toContainText("In tune");
  // Said once the string has stayed there for a moment.
  await expect(advice(page)).toContainText("Done");
  await expect(hearing(page)).toHaveText("110.0 Hz");
  await expect(target(page)).toHaveText("110.0 Hz");
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "0");

  await expect(string(page, "String 5, A, in tune")).toBeVisible();
  // Only the string that was played is ticked.
  await expect(string(page, /in tune/)).toHaveCount(1);
});

test("staying on another string measures the note against that one", async ({ page }) => {
  await openTuner(page);
  await expect(reading(page)).toContainText("A2");
  const autoDetect = page.getByRole("switch", { name: "Auto-detect" });
  await expect(autoDetect).toHaveAttribute("aria-checked", "true");

  await string(page, "String 6, E").click();
  await expect(string(page, "String 6, E")).toHaveAttribute("aria-pressed", "true");
  await expect(autoDetect).toHaveAttribute("aria-checked", "false");
  await expect(reading(page)).toContainText("E2");
  await expect(target(page)).toHaveText("82.4 Hz");
  await expect(advice(page)).toContainText("Over 50 cents sharp");
  await expect(advice(page)).toContainText("Tune down");
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "50");

  // Tapping it again follows whichever string is played.
  await string(page, "String 6, E").click();
  await expect(autoDetect).toHaveAttribute("aria-checked", "true");
  await expect(reading(page)).toContainText("A2");
  await expect(advice(page)).toContainText("In tune");
});

test("switching auto-detect off stays on the string being played, and on again lets go", async ({ page }) => {
  await openTuner(page);
  await expect(reading(page)).toContainText("A2");
  const autoDetect = page.getByRole("switch", { name: "Auto-detect" });

  await autoDetect.click();
  await expect(string(page, /String 5, A/)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Staying on this string.")).toBeVisible();

  await autoDetect.click();
  await expect(string(page, /String 5, A/)).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("Pluck any string and the tuner finds it.")).toBeVisible();
});

test("the string that was played can be heard, and the tuner does not listen to itself", async ({ page }) => {
  await openTuner(page);
  await expect(advice(page)).toContainText("In tune");

  await page.getByRole("button", { name: "Hear the A string" }).click();
  // While the app plays its own note the microphone is ignored, though the
  // same note is still coming in; afterwards it is heard again.
  await expect(advice(page)).toContainText("Pluck a string");
  await expect(hearing(page)).toHaveText("Nothing yet");
  await expect(meter(page)).not.toHaveAttribute("aria-valuenow");
  await expect(advice(page)).toContainText("In tune");
});

test("another tuning renames the strings and drops the ticks", async ({ page }) => {
  await openTuner(page);
  await expect(string(page, "String 5, A, in tune")).toBeVisible();

  await chooseTuning(page, "Drop D");
  await expect(picker(page)).toHaveAccessibleName("Instrument and tuning: Guitar, Drop D");
  await expect(picker(page)).toContainText("Drop D tuning, D A D G B E");
  await expect(string(page, /^String 6, D/)).toBeVisible();
  // The A string is the same in both tunings and is found again.
  await expect(string(page, "String 5, A, in tune")).toBeVisible();
  await expect(string(page, /in tune/)).toHaveCount(1);
});

test("a ukulele has four strings and leaves a note far below them alone until told which string it is", async ({ page }) => {
  await openTuner(page);
  await chooseInstrument(page, "Ukulele");
  await expect(page.getByRole("group", { name: "Strings" }).getByRole("button")).toHaveCount(4);

  // The note played is more than an octave below every ukulele string: that
  // is other sound in the room, or two strings ringing together.
  await page.waitForTimeout(1500);
  await expect(hearing(page)).toHaveText("Nothing yet");
  await expect(advice(page)).toContainText("Pluck a string");

  // Staying on a string measures everything against it, as for a new string
  // that is still very slack.
  await string(page, /^String 3, C/).click();
  await expect(reading(page)).toContainText("C4");
  await expect(advice(page)).toContainText("Over 50 cents flat");
  await expect(advice(page)).toContainText("Tune up");
  await expect(string(page, /in tune/)).toHaveCount(0);
});

test("chromatic mode names any note and has no strings or tunings", async ({ page }) => {
  await openTuner(page);
  await chooseInstrument(page, "Chromatic");

  await expect(page.getByRole("group", { name: "Strings" })).toHaveCount(0);
  await expect(picker(page)).toHaveAccessibleName("Instrument and tuning: Chromatic");
  await expect(reading(page)).toContainText("A2");
  await expect(advice(page)).toContainText("In tune");
  await expect(page.getByText("Play or sing any note and the tuner names it.")).toBeVisible();

  await picker(page).click();
  await expect(page.getByRole("radiogroup")).toHaveCount(0);
});

test("the sheet marks the tuning that is set and closes on Escape", async ({ page }) => {
  await page.goto("./");
  await picker(page).click();
  const sheet = page.getByRole("dialog", { name: "Instrument and tuning" });
  const tunings = sheet.getByRole("radiogroup", { name: "Tuning" }).getByRole("radio");

  await expect(tunings).toHaveCount(5);
  await expect(sheet.getByRole("radio", { name: "Standard" })).toHaveAttribute("aria-checked", "true");
  await expect(sheet.getByRole("radio", { checked: true })).toHaveCount(1);

  await sheet.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }).click();
  await expect(tunings).toHaveCount(4);

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("with A set to 446 the same string reads 23 cents flat", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Settings");
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Raise the pitch of A" }).click();
  await expect(page.getByRole("status", { name: "Pitch of A" })).toHaveText("446 Hz");

  await openTab(page, "Tuner");
  await expect(advice(page)).toContainText("23 cents flat");
  await expect(advice(page)).toContainText("Tune up");
  await expect(target(page)).toHaveText("111.5 Hz");
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "-23");
});

test("stopping lets go of the microphone and clears the reading", async ({ page }) => {
  await openTuner(page);
  await expect(reading(page)).toContainText("A2");

  await page.getByRole("button", { name: "Stop listening" }).click();
  await expect(reading(page)).toContainText("The tuner listens through your microphone.");
  await expect(meter(page)).toHaveCount(0);
  await expect(page.getByText("Or tap a string to hear its note and tune by ear.")).toBeVisible();

  await page.getByRole("button", { name: "Start tuning" }).click();
  await expect(advice(page)).toContainText("In tune");
});

test("the instrument and its tuning are remembered", async ({ page }) => {
  await page.goto("./");
  await chooseInstrument(page, "Ukulele");
  await chooseTuning(page, "Low G");

  await page.reload();
  await expect(picker(page)).toHaveAccessibleName("Instrument and tuning: Ukulele, Low G");

  // The guitar keeps its own tuning.
  await chooseInstrument(page, "Guitar");
  await expect(picker(page)).toHaveAccessibleName("Instrument and tuning: Guitar, Standard");
});
