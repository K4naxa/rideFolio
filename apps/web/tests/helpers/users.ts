import type { Page } from "@playwright/test";
import { waitForVerificationLink } from "./mailpit";

export const TEST_PASSWORD = "TestPassword123!";

export interface TestUser {
  email: string;
  password: string;
  username: string;
}

export function buildTestUser(): TestUser {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    email: `test+${id}@ridefolio.test`,
    password: TEST_PASSWORD,
    username: `u_${id}`.slice(0, 24),
  };
}

/**
 * Registers a fresh user through the UI, clicks the verification link from Mailpit,
 * and leaves the browser context with an ACTIVE session (cookies intact).
 *
 * After this returns, the page is on /onboarding because the router guard forces
 * any user without `onboardingCompleted=true` there (apps/web/src/router/index.ts).
 *
 * Use this when you want to keep the session alive — e.g. inside `auth.setup.ts`
 * before saving `storageState`, or before driving onboarding.
 */
export async function registerAndVerify(page: Page): Promise<TestUser> {
  const user = buildTestUser();

  await page.goto("/register");
  await page.getByTestId("email-input").fill(user.email);
  await page.getByTestId("password-input").fill(user.password);
  await page.getByTestId("confirm-password-input").fill(user.password);
  await page.getByTestId("username-input").fill(user.username);
  await page.getByTestId("submit").click();

  await page.waitForURL(/\/verify-email/);

  const verificationUrl = await waitForVerificationLink(user.email);
  await page.goto(verificationUrl);
  await page.waitForURL(/\/onboarding/);

  return user;
}

/**
 * Same as registerAndVerify, but clears cookies at the end so the next action
 * starts unauthenticated. Use in tests where the SUT is the login flow itself
 * (i.e. you need a verified account that has *not* yet started a session).
 */
export async function createVerifiedUser(page: Page): Promise<TestUser> {
  const user = await registerAndVerify(page);
  await page.context().clearCookies();
  return user;
}
