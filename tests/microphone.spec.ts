import { expect, test, type Page } from "@playwright/test";

import { advice, reading } from "./support/tuner";

/** A first visit: the browser has not been asked about the microphone yet. */
async function notAskedYet(page: Page) {
  await page.addInitScript(() => {
    navigator.permissions.query = () => Promise.resolve({ state: "prompt" } as PermissionStatus);
  });
}

/** Makes asking for the microphone fail the way a browser reports `name`. */
async function refuse(page: Page, name: string) {
  await page.addInitScript((errorName) => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("refused", errorName));
  }, name);
}

test("on a first visit nothing listens until Start tuning is tapped", async ({ page }) => {
  await notAskedYet(page);
  await page.goto("./");

  await expect(reading(page)).toContainText("The tuner listens through your microphone.");
  // Long enough for listening to have begun by itself, had it been going to.
  await page.waitForTimeout(800);
  await expect(page.getByRole("button", { name: "Stop listening" })).toHaveCount(0);

  await page.getByRole("button", { name: "Start tuning" }).click();
  await expect(advice(page)).toContainText("In tune");
});

test("a blocked microphone says how to allow it, and can be tried again", async ({ page }) => {
  await notAskedYet(page);
  await refuse(page, "NotAllowedError");
  await page.goto("./");

  await page.getByRole("button", { name: "Start tuning" }).click();
  await expect(page.getByRole("alert")).toContainText("The microphone is blocked");
  await expect(reading(page)).not.toContainText("The tuner listens through your microphone.");
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
});

test("a device without a microphone says so", async ({ page }) => {
  await notAskedYet(page);
  await refuse(page, "NotFoundError");
  await page.goto("./");

  await page.getByRole("button", { name: "Start tuning" }).click();
  await expect(page.getByRole("alert")).toContainText("No microphone was found");
});

test("a browser that cannot listen still lets a string be heard", async ({ page }) => {
  await notAskedYet(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", { value: undefined });
  });
  await page.goto("./");

  await page.getByRole("button", { name: "Start tuning" }).click();
  await expect(page.getByRole("alert")).toContainText("can't use the microphone");

  await page.getByRole("group", { name: "Strings" }).getByRole("button", { name: "String 5, A" }).click();
  await expect(page.getByRole("button", { name: "Hear the A string" })).toBeVisible();
});
