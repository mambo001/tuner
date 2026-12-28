import { expect, test, type Page } from "@playwright/test";

import { openTab } from "./support/nav";

const beats = (page: Page) => page.getByRole("img", { name: /^(Stopped|Beat \d of \d)$/ });

async function openMetronome(page: Page) {
  await page.goto("./");
  await openTab(page, "Metronome");
}

/** Every beat shown during `ms`, in order. */
async function watchBeats(page: Page, ms: number): Promise<string[]> {
  return beats(page).evaluate(
    (element, duration) =>
      new Promise<string[]>((resolve) => {
        const seen: string[] = [];
        const observer = new MutationObserver(() => seen.push(element.getAttribute("aria-label")!));
        observer.observe(element, { attributes: true, attributeFilter: ["aria-label"] });
        setTimeout(() => {
          observer.disconnect();
          resolve(seen);
        }, duration);
      }),
    ms,
  );
}

test("it counts through the bar and stops", async ({ page }) => {
  await openMetronome(page);
  await expect(beats(page)).toHaveAccessibleName("Stopped");

  await page.getByRole("slider", { name: "Tempo" }).press("End");
  await expect(page.getByText("240", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();

  const seen = await watchBeats(page, 3000);
  // 240 a minute is four a second: twelve in three seconds, give or take one at each end.
  expect(seen.length).toBeGreaterThanOrEqual(11);
  expect(seen.length).toBeLessThanOrEqual(13);
  // Each beat follows the one before, round and round the bar of four.
  const numbers = seen.map((label) => Number(/^Beat (\d) of 4$/.exec(label)![1]));
  for (let i = 1; i < numbers.length; i++) expect(numbers[i]).toBe((numbers[i - 1]! % 4) + 1);

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(beats(page)).toHaveAccessibleName("Stopped");
});

test("the time signature sets how many beats a bar has", async ({ page }) => {
  await openMetronome(page);
  await page.getByRole("slider", { name: "Tempo" }).press("End");
  await page.getByRole("group", { name: "Time signature" }).getByRole("button", { name: "3/4" }).click();
  await page.getByRole("button", { name: "Start" }).click();

  await expect(beats(page)).toHaveAccessibleName("Beat 3 of 3");
  await expect(beats(page)).toHaveAccessibleName("Beat 1 of 3");
});

test("the tempo can be nudged, tapped in, and is remembered", async ({ page }) => {
  await openMetronome(page);
  await expect(page.getByText("100", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Faster" }).click();
  await page.getByRole("button", { name: "Faster" }).click();
  await page.getByRole("button", { name: "Slower" }).click();
  await expect(page.getByText("101", { exact: true })).toBeVisible();

  // Four taps half a second apart ask for 120.
  const tap = page.getByRole("button", { name: "Tap tempo" });
  for (let i = 0; i < 4; i++) {
    await tap.click();
    await page.waitForTimeout(500);
  }
  const tapped = Number(await page.getByRole("status", { name: "Tempo" }).innerText());
  expect(tapped).toBeGreaterThanOrEqual(110);
  expect(tapped).toBeLessThanOrEqual(124);

  await page.reload();
  await expect(page.getByText(String(tapped), { exact: true })).toBeVisible();
});
