import type { Page } from "@playwright/test";
import { waitForVerificationLink } from "./mailpit";

export const TEST_PASSWORD = "password";

// Better Auth rejects requests whose Origin isn't in `trustedOrigins`. Playwright's
// APIRequestContext doesn't auto-set Origin, so we have to send one — and it has
// to match the frontend port the API was configured to trust (5173 dev, 4173 CI).
const TEST_ORIGIN = process.env.FRONTEND_URL ?? "http://localhost:5173";

export interface TestUserOptions {
  email: string;
  password: string;
  name: string;
}

export const SHARED_TEST_USER: TestUserOptions = {
  email: "shared-test-user@ridefolio.test",
  password: TEST_PASSWORD,
  name: "Shared test user",
};

//  Used in auth.setup.ts to create a shared test user for non-write tests
export function createSharedTestUser(page: Page) {
  return registerAndVerify(page, SHARED_TEST_USER);
}

export async function loginSharedTestUser(page: Page) {
  try {
    const res = await page.request.post("/api/auth/sign-in/email", {
      headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
      data: {
        email: SHARED_TEST_USER.email,
        password: SHARED_TEST_USER.password,
        rememberMe: true,
      },
    });

    if (res.ok()) {
      return res.json();
    }

    throw Error("Failed to login");
  } catch (error) {
    console.error("Error logging in shared test user:", error);
    throw error;
  }
}

// Build a user object with a unique email and password
export function buildTestUser(userOptions?: Partial<TestUserOptions>): TestUserOptions {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    email: userOptions?.email ?? `test+${id}@ridefolio.test`,
    password: userOptions?.password ?? TEST_PASSWORD,
    name: userOptions?.name ?? `u_${id}`,
  };
}

// API request to register a user and verify their email
export async function registerAndVerify(page: Page, userOptions?: Partial<TestUserOptions>): Promise<TestUserOptions> {
  const user = buildTestUser(userOptions);

  const response = await page.context().request.post("/api/auth/sign-up/email", {
    headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
    data: user,
  });

  if (!response.ok()) {
    console.error(`Sign up failed: ${response.status()} ${await response.text()}`);
    throw new Error(`Sign up failed: ${response.status()} ${await response.text()}`);
  }

  const verificationUrl = await waitForVerificationLink(user.email);
  await page.goto(verificationUrl);
  await page.waitForURL(/\/onboarding/);

  return user;
}

export async function deleteTestUser(page: Page) {
  try {
    // Delete the test user via the API.
    const response = await page.context().request.post("/api/auth/delete-user", {
      headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
      data: {},
    });
    if (!response.ok()) {
      console.error(`Delete user failed: ${response.status()} ${await response.text()}`);
    }
  } catch (error) {
    console.error("Error deleting test user:", error);
  }
}
