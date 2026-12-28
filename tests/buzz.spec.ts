import { expect, test, type Page } from "@playwright/test";

import { openTab } from "./support/nav";
import { openTuner, string } from "./support/tuner";

test.use({ permissions: ["microphone"] });

/** Records every buzz the app asks the phone for. */
async function recordBuzzes(page: Page) {
  await page.addInitScript(() => {
    const buzzes: unknown[] = [];
    Object.assign(window, { buzzes });
    navigator.vibrate = (pattern) => {
      buzzes.push(pattern);
      return true;
    };
  });
}

const buzzes = (page: Page) => page.evaluate(() => (window as unknown as { buzzes: unknown[] }).buzzes);

test("the phone buzzes once when a string comes into tune", async ({ page }) => {
  await recordBuzzes(page);
  await openTuner(page);
  await expect(string(page, "String 5, A, in tune")).toBeVisible();

  // The string keeps sounding in tune; that is still one buzz.
  await page.waitForTimeout(700);
  expect(await buzzes(page)).toEqual([60]);
});

test("with the buzz switched off the phone stays still", async ({ page }) => {
  await recordBuzzes(page);
  await page.goto("./");
  await openTab(page, "Settings");
  const buzz = page.getByRole("switch", { name: "Buzz when a string is in tune" });
  await expect(buzz).toHaveAttribute("aria-checked", "true");
  await buzz.click();
  await expect(buzz).toHaveAttribute("aria-checked", "false");

  await openTab(page, "Tuner");
  await expect(string(page, "String 5, A, in tune")).toBeVisible();
  expect(await buzzes(page)).toEqual([]);
});
