import type { Page } from "@playwright/test";
import { expect, test } from "./playwright/adminFixture";
import { findAdminFeedback, sendFeedback, uniqueFeedbackMessage, waitForFeedbackWrite } from "./helpers/feedback";

/*
  Other workers send feedback at the same time, so each test searches the
  admin list down to its own uniquely worded report. The fresh user's reports
  go when the fixture deletes them (the relation cascades).
*/

const feedbackList = (adminPage: Page) => adminPage.getByRole("region", { name: "Feedback", exact: true });
const feedbackPane = (adminPage: Page) => adminPage.getByRole("region", { name: "Feedback details" });

async function openReport(adminPage: Page, message: string) {
  await adminPage.goto("/admin/feedback");
  await adminPage.getByRole("textbox", { name: "Search feedback" }).fill(message);
  const rows = feedbackList(adminPage).getByRole("link");
  await expect(rows).toHaveCount(1);
  await rows.click();
  await expect(feedbackPane(adminPage).getByText(message)).toBeVisible();
}

test.describe("Triaging feedback as an admin", () => {
  test("a report a user sends reaches the admin, who moves it through triage", async ({
    page,
    adminPage,
    freshUser,
  }) => {
    const message = uniqueFeedbackMessage("The odometer field rejects decimals");
    const name = freshUser.user.name;

    // The user sends it from the feedback form.
    await page.goto("/feedback/new");
    const form = page.getByRole("dialog", { name: "Send feedback" });
    // The legacy Textarea doesn't tie its "Message" label to the field; it's the form's only textbox.
    await form.getByRole("textbox").fill(message);
    const sent = page.waitForResponse(
      (res) => res.url().endsWith("/api/feedback") && res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Send feedback" }).click();
    expect((await sent).ok()).toBe(true);
    await expect(form.getByText("Thank you for your feedback")).toBeVisible();

    // The admin finds it pending, with who sent it.
    await openReport(adminPage, message);
    const pane = feedbackPane(adminPage);
    await expect(pane.getByText(name, { exact: true })).toBeVisible();
    await expect(pane.getByText(new RegExp(freshUser.user.email.replace(/[.+]/g, "\\$&")))).toBeVisible();
    await expect(pane.getByText("Pending", { exact: true })).toBeVisible();

    // Reviewed, then resolved: each step is saved, and the report stays open.
    let write = waitForFeedbackWrite(adminPage, "PATCH");
    await pane.getByRole("button", { name: "Mark reviewed" }).click();
    expect((await write).status()).toBe(204);
    await expect(pane.getByText(`${name}'s feedback marked reviewed`)).toBeVisible();
    await expect(pane.getByText("Reviewed", { exact: true })).toBeVisible();
    expect((await findAdminFeedback(adminPage, message))?.status).toBe("REVIEWED");

    write = waitForFeedbackWrite(adminPage, "PATCH");
    await pane.getByRole("button", { name: "Resolve" }).click();
    expect((await write).status()).toBe(204);
    await expect(pane.getByText(`${name}'s feedback resolved`)).toBeVisible();
    await expect(pane.getByRole("button", { name: "Reopen" })).toBeVisible();
    expect((await findAdminFeedback(adminPage, message))?.status).toBe("RESOLVED");

    // Undo puts the last step back.
    write = waitForFeedbackWrite(adminPage, "PATCH");
    await pane.getByRole("button", { name: "Undo" }).click();
    expect((await write).status()).toBe(204);
    await expect(pane.getByText("Reviewed", { exact: true })).toBeVisible();
    expect((await findAdminFeedback(adminPage, message))?.status).toBe("REVIEWED");

    // The status tabs agree: it's under Reviewed, not Pending.
    const list = feedbackList(adminPage);
    await adminPage.getByRole("tab", { name: /^Pending/ }).click();
    await expect(list.getByRole("link")).toHaveCount(0);
    await adminPage.getByRole("tab", { name: /^Reviewed/ }).click();
    await expect(list.getByRole("link")).toHaveCount(1);
  });

  test("deletes a report for good", async ({ page, adminPage, freshUser }) => {
    const message = uniqueFeedbackMessage("Charts flicker on resize");
    await sendFeedback(page, message);

    await openReport(adminPage, message);
    await feedbackPane(adminPage).getByRole("button", { name: "More actions" }).click();
    await adminPage.getByRole("menuitem", { name: "Delete feedback" }).click();
    const write = waitForFeedbackWrite(adminPage, "DELETE");
    await adminPage.getByRole("dialog", { name: "Delete feedback" }).getByRole("button", { name: "Delete" }).click();
    expect((await write).status()).toBe(204);

    await expect(adminPage.getByText(`${freshUser.user.name}'s feedback deleted`, { exact: true })).toBeVisible();
    await expect(adminPage).toHaveURL(/\/admin\/feedback$/);
    await expect(adminPage.getByText("No feedback matches")).toBeVisible();
    expect(await findAdminFeedback(adminPage, message)).toBeUndefined();
  });

  test("keeps the reports admin-only", async ({ page, freshUser: _ }) => {
    expect((await page.request.get("/api/admin/feedback")).status()).toBe(403);
  });
});
