import { expect, test } from "@playwright/test";

import { openTab } from "./support/nav";

test("a chord is drawn for the guitar and for the ukulele", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Chords");

  await expect(page.getByRole("heading", { level: 2 })).toContainText("C major");
  await expect(page.getByRole("img", { name: /^C:/ })).toHaveAccessibleName(
    "C: not played, fret 3, fret 2, open, fret 1, open",
  );

  await page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }).click();
  await expect(page.getByRole("img", { name: /^C:/ })).toHaveAccessibleName("C: open, open, open, fret 3");
});

test("root and type choose the chord, and it can be played", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Chords");

  await page.getByRole("group", { name: "Root" }).getByRole("button", { name: "A", exact: true }).click();
  await page.getByRole("group", { name: "Chord type" }).getByRole("button", { name: "Minor seventh" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toContainText("Am7");
  await expect(page.getByRole("img", { name: /^Am7:/ })).toHaveAccessibleName(
    "Am7: not played, open, fret 2, open, fret 1, open",
  );

  await page.getByRole("button", { name: "Play chord" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toContainText("Am7");
});

test("a chord high up the neck says which fret the drawing starts at", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Chords");

  await page.getByRole("group", { name: "Root" }).getByRole("button", { name: "E♭" }).click();
  const diagram = page.getByRole("img", { name: /^E♭:/ });
  await expect(diagram).toHaveAccessibleName("E♭: not played, fret 6, fret 8, fret 8, fret 8, fret 6");
  await expect(diagram.getByText("6fr")).toBeVisible();
});

test("the instrument chosen for chords is remembered", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Chords");
  await page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }).click();

  await page.reload();
  await expect(
    page.getByRole("group", { name: "Instrument" }).getByRole("button", { name: "Ukulele" }),
  ).toHaveAttribute("aria-pressed", "true");
});
