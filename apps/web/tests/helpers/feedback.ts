import type { Page } from "@playwright/test";
import type { AdminFeedback } from "@repo/validation";

// A message no other worker's report will match, so the admin list can be searched down to it.
export function uniqueFeedbackMessage(prefix = "E2E feedback") {
  return `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// Sends feedback as the page's signed-in user, the way the form posts it (multipart).
export async function sendFeedback(page: Page, message: string) {
  const res = await page.request.post("/api/feedback", { multipart: { message } });
  if (!res.ok()) throw new Error(`Sending feedback failed: ${res.status()} ${await res.text()}`);
}

// The report as the API holds it now, or undefined once it's gone.
export async function findAdminFeedback(adminPage: Page, message: string) {
  const res = await adminPage.request.get("/api/admin/feedback");
  const reports = (await res.json()) as AdminFeedback[];
  return reports.find((report) => report.message === message);
}

export function waitForFeedbackWrite(adminPage: Page, method: "PATCH" | "DELETE") {
  return adminPage.waitForResponse(
    (res) => res.url().includes("/api/admin/feedback/") && res.request().method() === method,
  );
}
