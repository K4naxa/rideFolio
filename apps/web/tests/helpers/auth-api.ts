import type { Page } from "@playwright/test";

import { waitForVerificationLink } from "./mailpit";
import { buildTestUser, type TestUserOptions } from "./users";
import { FRONTEND_URL } from "../../playwright.config";

// ─── Shared request shape ──────────────────────────────────

const AUTH_HEADERS = {
  origin: FRONTEND_URL,
  "content-type": "application/json",
} as const;

// ─── Operations — throw on failure ─────────────────────────

// Signs up a user via the Better Auth API, then visits the verification link
// from Mailpit so the resulting account is email-verified and ready to onboard.
export async function registerAndVerify(page: Page, userOptions?: Partial<TestUserOptions>): Promise<TestUserOptions> {
  const user = buildTestUser(userOptions);

  const response = await page.context().request.post("/api/auth/sign-up/email", {
    headers: AUTH_HEADERS,
    data: user,
  });

  if (!response.ok()) {
    throw new Error(`Sign up failed: ${response.status()} ${await response.text()}`);
  }

  const verificationUrl = await waitForVerificationLink(user.email);
  await page.goto(verificationUrl);
  await page.waitForURL(/\/onboarding/);

  return user;
}

// Signs in via the Better Auth API. The browser context picks up the resulting
// session cookie, so subsequent `page` requests are authenticated.
export async function loginToTestUser(
  page: Page,
  credentials: { email: string; password: string; rememberMe?: boolean },
) {
  const res = await page.request.post("/api/auth/sign-in/email", {
    headers: AUTH_HEADERS,
    data: { rememberMe: true, ...credentials },
  });

  if (!res.ok()) {
    throw new Error(`Sign in failed: ${res.status()} ${await res.text()}`);
  }

  return res.json();
}

// ─── Queries — return a sensible default on failure ────────

// Returns whether the page's current session cookie maps to a live user.
// Used in fixture teardown to decide whether a re-login is needed before
// calling deleteTestUser, so it must not throw — network blips here would
// crash teardown and leak users.
export async function getActiveTestSession(page: Page): Promise<boolean> {
  try {
    const response = await page.context().request.get("/api/auth/get-session", {
      headers: AUTH_HEADERS,
    });

    const session = (await response.json()) as { user?: unknown } | null;
    return !!session?.user;
  } catch (error) {
    console.error("Error checking active session:", error);
    return false;
  }
}

// ─── Cleanup — swallow + log so teardown stays robust ──────

// Deletes the currently-authenticated user. Never throws: cleanup paths must
// keep running even when the session is gone or the user is already deleted.
// Failures are logged with a `[deleteTestUser]` prefix so leaked users are
// greppable in CI output.
export async function deleteTestUser(page: Page): Promise<void> {
  try {
    const response = await page.context().request.post("/api/auth/delete-user", {
      headers: AUTH_HEADERS,
      data: {},
    });

    if (!response.ok()) {
      console.error(`[deleteTestUser] failed: ${response.status()} ${await response.text()}`);
    }
  } catch (error) {
    console.error("[deleteTestUser] error:", error);
  }
}
