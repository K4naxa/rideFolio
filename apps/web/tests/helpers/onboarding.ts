import type { Page } from "@playwright/test";

/**
 * Drives the onboarding wizard to completion for the currently-signed-in user.
 *
 * Precondition: `page` has an active session and is currently on /onboarding
 * (the router guard's default landing for any user with onboardingCompleted=false).
 *
 * Postcondition: `onboardingCompleted=true` on the server, and the page has
 * routed away from /onboarding. The test should not care about the exact
 * destination — that's the wizard's choice (Dashboard, or a vehicle detail page).
 *
 * NOTE: The onboarding wizard (apps/web/src/views/Onboarding/OnboardingView.vue)
 * has a header-level "Skip" button that calls `auth.setOnboardingCompleted()`
 * and routes to /dashboard. There is also a full 3-step path ending in a real
 * vehicle creation. Either is a valid implementation choice — see TODO(human).
 */
export async function completeOnboarding(page: Page): Promise<void> {
  // TODO(human): implement onboarding completion.

  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.waitForURL(/\/dashboard/);
}
