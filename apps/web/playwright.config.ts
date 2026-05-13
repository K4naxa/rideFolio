import { defineConfig, devices } from "@playwright/test";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * Shared storage-state path. Kept in sync with `STORAGE_STATE` exported from
 * tests/auth.setup.ts. Playwright resolves relative paths from this config
 * file, so this lands at apps/web/playwright/.auth/user.json.
 */
const STORAGE_STATE = "tests/.output/playwright/.auth/user.json";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./tests/.output/test-results",
  reporter: [["html", { outputFolder: "./tests/.output/playwright-report" }]],
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },

  /* Configure projects for major browsers.
   *
   * The `setup` project runs once and produces a `storageState` JSON file at
   * STORAGE_STATE. Browser projects declare `dependencies: ["setup"]` so they
   * wait for it, then boot every test with that state pre-loaded — the user
   * is already verified + onboarded, no per-test login UI required.
   *
   * Specs that need an unauthenticated browser (login, register) opt out per-file:
   *   test.use({ storageState: { cookies: [], origins: [] } });
   */
  projects: [
    {
      name: "setup",
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], storageState: STORAGE_STATE },
      dependencies: ["setup"],
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], storageState: STORAGE_STATE },
      dependencies: ["setup"],
    },

    {
      name: "webkit",
      use: { ...devices["Desktop Safari"], storageState: STORAGE_STATE },
      dependencies: ["setup"],
    },
  ],

  /**
   * Boots the API and web servers before tests run.
   * Locally, reuses an already-running stack (faster); CI always starts fresh.
   * The Postgres/Redis/Mailpit services are expected to be up via `docker compose up` (or CI service containers).
   */
  webServer: [
    {
      command: "pnpm --filter api dev",
      cwd: "../..",
      url: "http://localhost:3001/api/auth/ok",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      command: "pnpm --filter web dev",
      cwd: "../..",
      url: "http://localhost:5173",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
  ],
});
