import { expect, test } from "@playwright/test";

import { meter, openTuner, reading, string } from "./support/tuner";

// The browser's microphone hears a guitar's A string 12 cents flat.
test.use({ permissions: ["microphone"] });

test("a flat string says by how much and which way to turn", async ({ page }) => {
  await openTuner(page);

  await expect(reading(page)).toContainText("A2");
  await expect(reading(page)).toContainText("12 cents flat. Tune up.");
  await expect(reading(page)).toContainText(/109\.[23] Hz/);
  await expect(meter(page)).toHaveAttribute("aria-valuenow", "-12");
});

test("a flat string is not ticked off, however long it sounds", async ({ page }) => {
  await openTuner(page);
  await expect(reading(page)).toContainText("12 cents flat");

  // Twice as long as a string in tune needs to be ticked.
  await page.waitForTimeout(1000);
  await expect(string(page, /in tune/)).toHaveCount(0);
  await expect(string(page, "String 5, A")).toBeVisible();
});
