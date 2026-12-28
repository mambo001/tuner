import { expect, test } from "@playwright/test";

import { openTab } from "./support/nav";

test("the navigation reaches every screen and marks the current one", async ({ page }) => {
  await page.goto("./");
  const nav = page.getByRole("navigation", { name: "Main" });

  for (const tab of ["Metronome", "Chords", "Settings", "Tuner"] as const) {
    await openTab(page, tab);
    await expect(page.getByRole("heading", { level: 1, name: tab })).toBeVisible();
    await expect(nav.getByRole("link", { name: tab })).toHaveAttribute("aria-current", "page");
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
  }
});

test("an address that does not exist opens the tuner", async ({ page }) => {
  await page.goto("./#/nowhere");
  await expect(page.getByRole("heading", { level: 1, name: "Tuner" })).toBeVisible();
});
