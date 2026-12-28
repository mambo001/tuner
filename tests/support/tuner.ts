import { expect, type Page } from "@playwright/test";

/** The note, the advice and the frequency in the middle of the tuner. */
export const reading = (page: Page) => page.getByRole("status", { name: "Reading" });

export const meter = (page: Page) => page.getByRole("meter", { name: "How far off, in cents" });

export const string = (page: Page, name: string | RegExp) =>
  page.getByRole("group", { name: "Strings" }).getByRole("button", { name });

/** Opens the tuner and waits until it listens, which it does by itself. */
export async function openTuner(page: Page) {
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Stop listening" })).toBeVisible();
}
