import { expect, test } from "@playwright/test";

import { openTab } from "./support/nav";

test.use({ serviceWorkers: "allow" });

test("once opened, the app starts without a connection", async ({ page, context }) => {
  await page.goto("./");
  // The app is kept on the phone once its service worker has taken over.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve));
    }
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Tuner" })).toBeVisible();

  await openTab(page, "Chords");
  await expect(page.getByRole("img", { name: /^C:/ })).toBeVisible();
  // The font comes from the phone as well, not from the network.
  expect(await page.evaluate(() => document.fonts.check("16px Roboto"))).toBe(true);
});

test("the app can be installed: it has a manifest with icons", async ({ page, request }) => {
  await page.goto("./");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(href!)).json();

  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
});
