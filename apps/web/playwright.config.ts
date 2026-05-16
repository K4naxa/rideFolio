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
const STORAGE_STATE = "tests/.output/.auth/user.json";

/**
 * Mode toggle: locally we run against the dev servers (fast feedback, HMR),
 * in CI we run against the actual production artifacts (`node dist/main` and
 * `vite preview`) so the same code path that ships is what gets tested.
 * Different web port keeps the two modes from colliding on a dev box.
 */
const isCI = !!process.env.CI;
const WEB_PORT = isCI ? 4173 : 5173;
const WEB_URL = `http://localhost:${WEB_PORT}`;
const API_URL = "http://localhost:3001";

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
    baseURL: WEB_URL,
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
   *
   * - Local (`pnpm test:e2e`): dev servers on :3001 / :5173 with HMR. Reuses an
   *   already-running stack if present, for fast iteration.
   * - CI (`process.env.CI`): production artifacts. `node dist/main` for the API
   *   (`start:prod`) and `vite preview` for the web on :4173. Build is expected
   *   to have run earlier in the workflow — preview serves dist/ directly.
   *
   * Postgres/Redis/Mailpit are expected to be up via `docker compose up` locally,
   * or as GitHub Actions service containers in CI.
   */
  webServer: [
    {
      command: isCI ? "pnpm --filter api start:prod" : "pnpm --filter api dev",
      cwd: "../..",
      url: `${API_URL}/api/auth/ok`,
      reuseExistingServer: !isCI,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
    },
    {
      command: isCI ? `pnpm --filter web exec vite preview --port ${WEB_PORT} --strictPort` : "pnpm --filter web dev",
      cwd: "../..",
      url: WEB_URL,
      reuseExistingServer: !isCI,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
    },
  ],
});
