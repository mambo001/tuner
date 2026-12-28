import { expect, test } from "@playwright/test";

import { openTab } from "./support/nav";
import { meter, openTuner, reading, string } from "./support/tuner";

// The browser's microphone hears a guitar's A string, exactly in tune, and
// the microphone was allowed on an earlier visit.
test.use({ permissions: ["microphone"] });

test("a string in tune is found, named and ticked off", async ({ page }) => {
  await openTuner(page);

  await expect(reading(page)).toContainText("A2");
  await expect(reading(page)).toContainText("In tune");
  await expect(reading(page)).toContainText("110.0 Hz");
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "0");

  await expect(string(page, "String 5, A, in tune")).toBeVisible();
  // Only the string that was played is ticked.
  await expect(string(page, /in tune/)).toHaveCount(1);
});

test("staying on another string measures the note against that one", async ({ page }) => {
  await openTuner(page);
  await expect(reading(page)).toContainText("A2");

  await string(page, "String 6, E").click();
  await expect(string(page, "String 6, E")).toHaveAttribute("aria-pressed", "true");
  await expect(reading(page)).toContainText("E2");
  await expect(reading(page)).toContainText("More than 50 cents sharp. Tune down.");
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "50");

  // Tapping it again follows whichever string is played.
  await string(page, "String 6, E").click();
  await expect(reading(page)).toContainText("A2");
  await expect(reading(page)).toContainText("In tune");
});

test("a string that is stayed on can be heard", async ({ page }) => {
  await openTuner(page);
  await expect(page.getByRole("button", { name: /^Hear the/ })).toHaveCount(0);

  await string(page, /String 5, A/).click();
  await page.getByRole("button", { name: "Hear the A string" }).click();
  // While the app plays its own note it does not listen to it.
  await expect(reading(page)).not.toContainText("In tune");
  await expect(page.getByRole("heading", { level: 1, name: "Tuner" })).toBeVisible();
});

test("another tuning renames the strings and drops the ticks", async ({ page }) => {
  await openTuner(page);
  await expect(string(page, "String 5, A, in tune")).toBeVisible();

  await page.getByLabel("Tuning").selectOption({ label: "Drop D (D A D G B E)" });
  await expect(string(page, /^String 6, D/)).toBeVisible();
  // The A string is the same in both tunings and is found again.
  await expect(string(page, "String 5, A, in tune")).toBeVisible();
  await expect(string(page, /in tune/)).toHaveCount(1);
});

test("a ukulele has four strings and takes the same note for a slack C", async ({ page }) => {
  await openTuner(page);
  await page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }).click();

  await expect(page.getByRole("group", { name: "Strings" }).getByRole("button")).toHaveCount(4);
  await expect(reading(page)).toContainText("C4");
  await expect(reading(page)).toContainText("More than 50 cents flat. Tune up.");
  await expect(string(page, /in tune/)).toHaveCount(0);
});

test("chromatic mode names any note and has no strings", async ({ page }) => {
  await openTuner(page);
  await page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Chromatic" }).click();

  await expect(page.getByRole("group", { name: "Strings" })).toHaveCount(0);
  await expect(page.getByLabel("Tuning")).toHaveCount(0);
  await expect(reading(page)).toContainText("A2");
  await expect(reading(page)).toContainText("In tune");
});

test("with A set to 446 the same string reads 23 cents flat", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Settings");
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Raise the pitch of A" }).click();
  await expect(page.getByRole("status", { name: "Pitch of A" })).toHaveText("446 Hz");

  await openTab(page, "Tuner");
  await expect(reading(page)).toContainText("23 cents flat. Tune up.");
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "-23");
});

test("stopping lets go of the microphone and clears the reading", async ({ page }) => {
  await openTuner(page);
  await expect(reading(page)).toContainText("A2");

  await page.getByRole("button", { name: "Stop listening" }).click();
  await expect(reading(page)).toContainText("Not listening");
  await expect(meter(page)).not.toHaveAttribute("aria-valuenow");

  await page.getByRole("button", { name: "Start tuning" }).click();
  await expect(reading(page)).toContainText("In tune");
});

test("the instrument and its tuning are remembered", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }).click();
  await page.getByLabel("Tuning").selectOption({ label: "Low G (G C E A)" });

  await page.reload();
  await expect(
    page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Tuning")).toHaveValue("low-g");

  // The guitar keeps its own tuning.
  await page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Guitar" }).click();
  await expect(page.getByLabel("Tuning")).toHaveValue("standard");
});
