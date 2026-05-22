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
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5174";
// Are we running tests in CI environment
const isCI = !!process.env.CI;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./tests/.output/test-results",
  reporter: [["html", { outputFolder: "./tests/.output/playwright-report" }]],

  /**
   * NOTE: container startup + DB migrate/seed is NOT done here. Playwright
   * launches `webServer` (the API) BEFORE `globalSetup` runs, so the infra the
   * API needs at boot has to exist beforehand. That lifecycle lives in
   * tests/run-e2e.mjs, which brackets `playwright test`. See that file and the
   * `test:e2e` script in package.json.
   */

  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 0 : 0,
  /* Opt out of parallel tests on CI. */
  workers: isCI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: FRONTEND_URL,
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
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
      command: isCI
        ? "pnpm --filter api exec prisma migrate deploy && pnpm --filter api exec prisma db seed && pnpm --filter api start:prod"
        : // `down -v` wipes ALL volumes (postgres, redis, minio) so each run starts
          // pristine — this kills the orphaned-session bug where Redis kept sessions
          // for users a recreated Postgres no longer had. The API self-provisions
          // its S3 bucket on boot (S3Service.ensureBucket), so no bucket-init step.
          "docker compose -f docker-compose.test.yml down -v && docker compose -f docker-compose.test.yml up -d --wait && pnpm --filter api exec prisma migrate deploy && pnpm --filter api exec prisma db seed && pnpm --filter api dev",
      cwd: "../..",
      url: "http://localhost:3101/api/auth/ok",
      reuseExistingServer: false,
      env: {
        NODE_ENV: "test",
        DISABLE_THROTTLE: "true",
        PORT: "3101",
        BETTER_AUTH_URL: "http://localhost:3101",
        BACKEND_URL: "http://localhost:3101",
        FRONTEND_URL: FRONTEND_URL,
        DATABASE_URL: "postgresql://root:root@localhost:5433/ridefolio-test?schema=public",
        REDIS_URL: "redis://default:password@localhost:6380",
        S3_ENDPOINT: "http://localhost:9011",
        S3_REGION: "hel1",
        S3_ACCESS_KEY_ID: "minioadmin",
        S3_SECRET_ACCESS_KEY: "minioadmin",
        S3_BUCKET: "ridefolio-test",
        SMTP_PORT: "1026",
      },
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
    },
    {
      command: isCI ? "pnpm --filter web preview" : "pnpm --filter web dev --port 5174",
      cwd: "../..",
      url: FRONTEND_URL,
      env: {
        VITE_FRONTEND_URL: FRONTEND_URL,
        // Point the Vite dev-server proxy at the test API (booted on 3101 above),
        // not the default dev port baked into vite.config.ts.
        BACKEND_URL: "http://localhost:3101",
      },
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
    },
  ],
});
