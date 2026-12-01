import { beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAdminFeedback } from "@/test/admin-feedback-factories.ts";
import FeedbackManageMenu from "./FeedbackManageMenu.vue";

/**
 * The ⋯ menu on a report: what it offers, and that delete asks first. Running
 * the delete is the detail view's (AdminFeedbackDetailView.spec.ts).
 */

function renderMenu() {
  const item = buildAdminFeedback({
    user: { id: "user-1", name: "Ada Lovelace", email: "ada@example.com", image: null },
  });
  const onDelete = vi.fn();
  const screen = renderWithApp(FeedbackManageMenu, { props: { item, onDelete } });
  return { screen, onDelete };
}

describe("FeedbackManageMenu", () => {
  describe("desktop", () => {
    beforeEach(async () => {
      await page.viewport(1280, 900);
    });

    async function openMenu() {
      const rendered = renderMenu();
      await rendered.screen.getByRole("button", { name: "More actions" }).click();
      await expect.element(page.getByRole("menu")).toBeVisible();
      return rendered;
    }

    test("offers opening the sender and deleting the report", async () => {
      await openMenu();

      const items = page
        .getByRole("menuitem")
        .elements()
        .map((item) => item.textContent?.trim());
      expect(items).toEqual(["Open user", "Delete feedback"]);
    });

    test("opens the sender's account", async () => {
      const { screen } = await openMenu();
      const push = vi.spyOn(screen.router, "push").mockResolvedValue(undefined);

      await page.getByRole("menuitem", { name: "Open user" }).click();

      expect(push).toHaveBeenCalledWith({ name: "admin-user", params: { userId: "user-1" } });
    });

    test("asks before deleting, and deletes once confirmed", async () => {
      const { onDelete } = await openMenu();

      await page.getByRole("menuitem", { name: "Delete feedback" }).click();
      const dialog = page.getByRole("dialog", { name: "Delete feedback" });
      await expect.element(dialog.getByText(/Ada Lovelace\s*'s report and its attachments are deleted/)).toBeVisible();
      expect(onDelete).not.toHaveBeenCalled();

      await dialog.getByRole("button", { name: "Delete" }).click();

      await expect.element(dialog).not.toBeInTheDocument();
      expect(onDelete).toHaveBeenCalledOnce();
    });

    test("does nothing when the delete is cancelled", async () => {
      const { onDelete } = await openMenu();

      await page.getByRole("menuitem", { name: "Delete feedback" }).click();
      const dialog = page.getByRole("dialog", { name: "Delete feedback" });
      await dialog.getByRole("button", { name: "Cancel" }).click();

      await expect.element(dialog).not.toBeInTheDocument();
      expect(onDelete).not.toHaveBeenCalled();
    });
  });

  describe("phone", () => {
    // The viewport outlives a test; this is the browser project's default phone size.
    beforeEach(async () => {
      await page.viewport(414, 896);
    });

    test("opens the same actions as a sheet titled with the sender", async () => {
      const { screen } = renderMenu();

      await screen.getByRole("button", { name: "More actions" }).click();
      const sheet = page.getByRole("dialog", { name: "Ada Lovelace" });
      await expect.element(sheet.getByText("ada@example.com")).toBeVisible();
      await expect.element(sheet.getByRole("button", { name: "Open user" })).toBeVisible();
      await expect.element(sheet.getByRole("button", { name: "Delete feedback" })).toBeVisible();
    });
  });
});
