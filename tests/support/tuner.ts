import { expect, type Page } from "@playwright/test";

/** The card with the note, the frequencies, the scale and the advice. */
export const reading = (page: Page) => page.getByRole("region", { name: "Pitch" });

/** How far off the note is and which way to turn: "12 cents flat", "Tune up". */
export const advice = (page: Page) => reading(page).getByRole("status");

/** The frequency the microphone hears. */
export const hearing = (page: Page) => reading(page).getByRole("definition").first();

/** The frequency the string should have. */
export const target = (page: Page) => reading(page).getByRole("definition").last();

export const meter = (page: Page) => page.getByRole("meter", { name: "How far off, in cents" });

export const string = (page: Page, name: string | RegExp) =>
  page.getByRole("group", { name: "Strings" }).getByRole("button", { name });

/** The button that says which instrument and tuning are set. */
export const picker = (page: Page) => page.getByRole("button", { name: /^Instrument and tuning:/ });

/** Opens the tuner and waits until it listens, which it does by itself. */
export async function openTuner(page: Page) {
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Stop listening" })).toBeVisible();
}

/** Chooses an instrument in the sheet and closes it again. */
export async function chooseInstrument(page: Page, name: "Guitar" | "Ukulele" | "Chromatic") {
  await picker(page).click();
  const sheet = page.getByRole("dialog", { name: "Instrument and tuning" });
  await sheet.getByRole("group", { name: "Instrument" }).getByRole("button", { name }).click();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
}

/** Chooses a tuning of the instrument that is set; that closes the sheet. */
export async function chooseTuning(page: Page, name: string) {
  await picker(page).click();
  const sheet = page.getByRole("dialog", { name: "Instrument and tuning" });
  await sheet.getByRole("radiogroup", { name: "Tuning" }).getByRole("radio", { name, exact: true }).click();
  await expect(sheet).toBeHidden();
}
