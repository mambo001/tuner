import { expect, test } from "@playwright/test";

import { openTab } from "./support/nav";

test("the pitch of A moves between 430 and 450 and goes back to 440", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Settings");
  const pitch = page.getByRole("status", { name: "Pitch of A" });
  await expect(pitch).toHaveText("440 Hz");
  await expect(page.getByRole("button", { name: "Back to 440" })).toHaveCount(0);

  const lower = page.getByRole("button", { name: "Lower the pitch of A" });
  for (let i = 0; i < 10; i++) await lower.click();
  await expect(pitch).toHaveText("430 Hz");
  await expect(lower).toBeDisabled();

  await page.reload();
  await expect(pitch).toHaveText("430 Hz");

  await page.getByRole("button", { name: "Back to 440" }).click();
  await expect(pitch).toHaveText("440 Hz");
});

test("the theme can be set and is remembered", async ({ page }) => {
  await page.goto("./");
  await openTab(page, "Settings");
  const theme = page.getByRole("group", { name: "Theme" });
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  await theme.getByRole("button", { name: "Dark" }).click();
  await expect.poll(background).toBe("rgb(18, 18, 18)");

  await page.reload();
  await expect(theme.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(background).toBe("rgb(18, 18, 18)");

  await theme.getByRole("button", { name: "Light" }).click();
  await expect.poll(background).toBe("rgb(255, 255, 255)");
});
