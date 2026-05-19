import type { Page } from "@playwright/test";

import { completeOnboarding } from "./onboarding";
import { loginToTestUser, registerAndVerify } from "./auth-api";

// ─── Types & constants ─────────────────────────────────────

export const TEST_PASSWORD = "password";

export interface TestUserOptions {
  email: string;
  password: string;
  name: string;
}

// ─── Shared test user ──────────────────────────────────────

// One stable account that non-write specs share via the persisted storageState
// produced in auth.setup.ts. Anything that mutates account state (deletes,
// rotates passwords) MUST use a fresh user instead — see freshUserFixture.
export const SHARED_TEST_USER: TestUserOptions = {
  email: "shared-test-user@ridefolio.test",
  password: TEST_PASSWORD,
  name: "Shared test user",
};

export function createSharedTestUser(page: Page) {
  return registerAndVerify(page, SHARED_TEST_USER);
}

export function loginSharedTestUser(page: Page) {
  return loginToTestUser(page, {
    email: SHARED_TEST_USER.email,
    password: SHARED_TEST_USER.password,
  });
}

// ─── Fresh user factory ────────────────────────────────────

// Builds a TestUserOptions object with a unique email + name. Does not touch
// the API — pair with registerAndVerify (or createReadyTestUser) to persist.
export function buildTestUser(overrides?: Partial<TestUserOptions>): TestUserOptions {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    email: overrides?.email ?? `test+${id}@ridefolio.test`,
    password: overrides?.password ?? TEST_PASSWORD,
    name: overrides?.name ?? `u_${id}`,
  };
}

// Registers a brand-new user, verifies their email, and completes onboarding.
// The returned user is fully provisioned and the page session is authenticated.
export async function createReadyTestUser(page: Page, overrides?: Partial<TestUserOptions>): Promise<TestUserOptions> {
  const user = await registerAndVerify(page, overrides);
  await completeOnboarding(page);
  return user;
}
