import { defineConfig, devices } from "@playwright/test";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */

// import dotenv from "dotenv";
// import path from "path";
// dotenv.config({ path: path.resolve(__dirname, ".env") });

/**
 * Shared storage-state path. Kept in sync with `STORAGE_STATE` exported from
 * tests/auth.setup.ts. Playwright resolves relative paths from this config
 * file, so this lands at apps/web/playwright/.auth/user.json.
 */
const STORAGE_STATE = "tests/.output/.auth/user.json";
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5174";

/*
  The admin the admin specs sign in as. The API's webServer command creates it
  with the dev seeder (prisma/seeds/dev), which signs up through Better Auth and
  sets the role, since nothing in the app can make an admin.
*/
export const E2E_ADMIN = { email: "e2e-admin@ridefolio.test", password: "e2e-admin-password", name: "E2E-Admin" };
const SEED_ADMIN = `pnpm --filter api seed:dev-admin --yes --reset --vehicles 1 --months 1 --seed 1 --name ${E2E_ADMIN.name} --email ${E2E_ADMIN.email} --password ${E2E_ADMIN.password}`;
// Are we running tests in CI environment
const isCI = !!process.env.CI;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./tests/.output/test-results",
  reporter: isCI
    ? "list"
    : [
        ["list"],
        ["json", { outputFile: "./tests/.output/test-results.json" }],
        ["html", { outputFolder: "./tests/.output/playwright-report" }],
      ],

  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 1 : 3,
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
   */
  webServer: [
    {
      command: isCI
        ? `pnpm --filter api exec prisma migrate deploy && pnpm --filter api exec prisma db seed && ${SEED_ADMIN} && pnpm --filter api start:prod`
        : // `down -v` wipes ALL volumes (postgres, redis, garage) so each run starts
          // pristine — this kills the orphaned-session bug where Redis kept sessions
          // for users a recreated Postgres no longer had.
          `docker compose -f docker-compose.test.yml down -v && docker compose -f docker-compose.test.yml up -d --wait && pnpm --filter api exec prisma migrate deploy && pnpm --filter api exec prisma db seed && ${SEED_ADMIN} && pnpm --filter api dev`,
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
        // Garage from docker-compose.test.yml; region must match s3_region in garage.toml.
        S3_ENDPOINT: "http://localhost:3910",
        S3_REGION: "garage",
        S3_ACCESS_KEY_ID: "GK000000000000000000000002",
        S3_SECRET_ACCESS_KEY: "2222222222222222222222222222222222222222222222222222222222222222",
        S3_BUCKET: "ridefolio-test",
        SMTP_PORT: "1026",
      },
      timeout: 120_000,
      // stdout: "pipe",
      // stderr: "pipe",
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
      // stdout: "pipe",
      // stderr: "pipe",
    },
  ],
});
