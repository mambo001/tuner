import { defineConfig, devices } from "@playwright/test";

import { FLAT, IN_TUNE } from "./tests/support/tones.ts";

const port = Number(process.env.PORT ?? 4174);
const baseURL = `http://localhost:${port}/tuner/`;

/**
 * A browser whose microphone is a sound file, and which allows the microphone
 * without asking.
 */
const hearing = (file: string) => ({
  ...devices["Pixel 7"],
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${file}`,
    ],
  },
});

export default defineConfig({
  testDir: "tests",
  globalSetup: "./tests/support/global-setup.ts",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    // Specs that exercise caching opt back in with
    // test.use({ serviceWorkers: "allow" }).
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
  projects: [
    // Hears a guitar's A string exactly in tune.
    { name: "in-tune", testIgnore: /\.flat\.spec\.ts$/, use: hearing(IN_TUNE.file) },
    // Hears the same string 12 cents flat.
    { name: "flat", testMatch: /\.flat\.spec\.ts$/, use: hearing(FLAT.file) },
  ],
  // Tests run against the production build, the same files that get deployed.
  webServer: {
    command: `bun run build && bun run preview --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
