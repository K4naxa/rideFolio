import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { AdminFeedback, FileAsset } from "@repo/validation";
import { formatDateTime } from "@/lib/utils/date.ts";
import { buildAdminFeedback } from "@/test/admin-feedback-factories.ts";
import { httpError } from "@/test/admin-users-api-mock.ts";
import { mockAdminFeedbackApi, renderAdminFeedbackAt } from "@/test/renderAdminFeedback.ts";
import { buildImageAsset } from "../../../../tests/helpers/utils.ts";

/**
 * One report at `/admin/feedback/:feedbackId`, through the real route tree and
 * queries, on desktop where it is the right pane: what it shows, the triage bar
 * for each status (with its undo), and deleting from the ⋯ menu. The list is
 * AdminFeedbackView.spec.ts's.
 */

const { toastAdd } = vi.hoisted(() => ({ toastAdd: vi.fn() }));
vi.mock("@nuxt/ui/composables", () => ({ useToast: () => ({ add: toastAdd }) }));

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => {
  vi.restoreAllMocks();
  toastAdd.mockReset();
});

const ADA = { id: "u-ada", name: "Ada Lovelace", email: "ada@example.com", image: null };

function adaReport(values?: Partial<AdminFeedback>) {
  return buildAdminFeedback({
    id: "fb-ada",
    message: "The refill form forgets the station name.",
    createdAt: new Date("2026-11-20T09:30:00Z"),
    user: ADA,
    ...values,
  });
}

type Screen = Awaited<ReturnType<typeof renderAdminFeedbackAt>>["screen"];

const pane = (screen: Screen) => screen.getByRole("region", { name: "Feedback details" });
const list = (screen: Screen) => screen.getByRole("region", { name: "Feedback", exact: true });
const statusIn = (screen: Screen, label: string) => pane(screen).getByText(label, { exact: true });
// Labelled buttons in the pane, in order; the icon-only ⋯ button has no text and drops out.
const triageButtons = (screen: Screen) =>
  pane(screen)
    .getByRole("button")
    .elements()
    .map((b) => b.textContent?.trim())
    .filter(Boolean);

describe("AdminFeedbackDetailView", () => {
  describe("the report", () => {
    test("shows who sent it, when, its status and the full message", async () => {
      mockAdminFeedbackApi([adaReport({ message: "Line one.\nLine two." })]);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await expect.element(pane(screen).getByText("Ada Lovelace", { exact: true })).toBeVisible();
      await expect.element(pane(screen).getByText(/ada@example\.com/)).toBeVisible();
      await expect.element(pane(screen).getByText(formatDateTime("2026-11-20T09:30:00Z"))).toBeVisible();
      await expect.element(statusIn(screen, "Pending")).toBeVisible();
      await expect.element(pane(screen).getByText(/Line one\.\s+Line two\./)).toBeVisible();
    });

    test("shows the attachments under the message", async () => {
      const pdf: FileAsset = {
        assetType: "PDF",
        originalName: "receipt.pdf",
        mimeType: "application/pdf",
        sizeBytes: 2048,
        url: "https://example.com/receipt.pdf",
      };
      mockAdminFeedbackApi([adaReport({ files: [buildImageAsset({ originalName: "crash.png" }), pdf] })]);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      const attachments = pane(screen).getByRole("region", { name: "Attachments" });
      await expect.element(attachments.getByRole("heading", { name: "Attachments" })).toBeVisible();
      await expect.element(attachments.getByRole("img", { name: "crash.png" })).toBeVisible();
      await expect.element(attachments.getByRole("button", { name: "receipt.pdf" })).toBeVisible();
    });

    test("leaves the attachments section out when there are none", async () => {
      mockAdminFeedbackApi([adaReport({ files: [] })]);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await expect.element(pane(screen).getByText("The refill form forgets the station name.")).toBeVisible();
      await expect.element(pane(screen).getByRole("region", { name: "Attachments" })).not.toBeInTheDocument();
    });

    test("shows a skeleton while the reports load", async () => {
      mockAdminFeedbackApi([], { list: new Promise<never>(() => {}) });
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await expect.element(pane(screen).getByText("Loading feedback")).toBeInTheDocument();
    });

    test("says the report is gone when it isn't in the list, and leads back to it", async () => {
      mockAdminFeedbackApi([adaReport()]);
      const { screen, router } = await renderAdminFeedbackAt("/admin/feedback/fb-missing");

      await expect.element(pane(screen).getByText("Feedback not found")).toBeVisible();

      await pane(screen).getByRole("link", { name: "Back to feedback" }).click();

      await expect.poll(() => router.currentRoute.value.name).toBe("admin-feedback");
    });
  });

  describe("triage", () => {
    test.each([
      ["PENDING", ["Close", "Resolve", "Mark reviewed"]],
      ["REVIEWED", ["Close", "Back to pending", "Resolve"]],
      ["RESOLVED", ["Reopen"]],
      ["CLOSED", ["Reopen"]],
    ] as const)("offers the next steps for a %s report, the main one last", async (status, buttons) => {
      mockAdminFeedbackApi([adaReport({ status })]);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");
      await expect.element(pane(screen).getByRole("button", { name: buttons[buttons.length - 1] })).toBeVisible();

      expect(triageButtons(screen)).toEqual(buttons);
    });

    test("moves the report on, says so, and keeps it open", async () => {
      const { patch } = mockAdminFeedbackApi([adaReport({ status: "PENDING" })]);
      const { screen, router } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await pane(screen).getByRole("button", { name: "Mark reviewed" }).click();

      expect(patch).toHaveBeenCalledWith("/admin/feedback/fb-ada", { status: "REVIEWED" });
      await expect.element(pane(screen).getByText("Ada's feedback marked reviewed")).toBeVisible();
      await expect.element(statusIn(screen, "Reviewed")).toBeVisible();
      await expect.element(list(screen).getByRole("link", { name: /Ada Lovelace/ })).toHaveTextContent("Reviewed");
      // The bar now offers the reviewed report's steps, on the same report.
      await expect.element(pane(screen).getByRole("button", { name: "Back to pending" })).toBeVisible();
      expect(router.currentRoute.value.fullPath).toBe("/admin/feedback/fb-ada");
    });

    test("shows the new status before the server answers", async () => {
      mockAdminFeedbackApi([adaReport({ status: "PENDING" })], { patch: new Promise<never>(() => {}) });
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await pane(screen).getByRole("button", { name: "Resolve" }).click();

      await expect.element(statusIn(screen, "Resolved")).toBeVisible();
      await expect.element(pane(screen).getByRole("button", { name: "Reopen" })).toBeVisible();
    });

    test("undoes the last step", async () => {
      const { patch } = mockAdminFeedbackApi([adaReport({ status: "REVIEWED" })]);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await pane(screen).getByRole("button", { name: "Close" }).click();
      await expect.element(pane(screen).getByText("Ada's feedback closed")).toBeVisible();
      await expect.element(statusIn(screen, "Closed")).toBeVisible();

      await pane(screen).getByRole("button", { name: "Undo" }).click();

      expect(patch).toHaveBeenLastCalledWith("/admin/feedback/fb-ada", { status: "REVIEWED" });
      await expect.element(statusIn(screen, "Reviewed")).toBeVisible();
      await expect.element(pane(screen).getByText("Ada's feedback closed")).not.toBeInTheDocument();
    });

    test("puts the old status back and says so when the update fails", async () => {
      mockAdminFeedbackApi([adaReport({ status: "PENDING" })], { patch: httpError(500) });
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await pane(screen).getByRole("button", { name: "Mark reviewed" }).click();

      await expect
        .poll(() => toastAdd)
        .toHaveBeenCalledWith(expect.objectContaining({ title: "Couldn't update the report", color: "error" }));
      await expect.element(statusIn(screen, "Pending")).toBeVisible();
      await expect.element(pane(screen).getByRole("button", { name: "Mark reviewed" })).toBeVisible();
    });

    test("drops the note about the last step when another report opens", async () => {
      const grace = buildAdminFeedback({
        id: "fb-grace",
        message: "Dark mode charts are hard to read.",
        user: { id: "u-grace", name: "Grace Hopper", email: "grace@example.com", image: null },
      });
      mockAdminFeedbackApi([adaReport(), grace]);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");

      await pane(screen).getByRole("button", { name: "Mark reviewed" }).click();
      await expect.element(pane(screen).getByText("Ada's feedback marked reviewed")).toBeVisible();

      await list(screen)
        .getByRole("link", { name: /Grace Hopper/ })
        .click();

      await expect.element(pane(screen).getByText("Dark mode charts are hard to read.")).toBeVisible();
      await expect.element(pane(screen).getByText("Ada's feedback marked reviewed")).not.toBeInTheDocument();
    });
  });

  describe("deleting", () => {
    async function confirmDelete(screen: Screen) {
      await pane(screen).getByRole("button", { name: "More actions" }).click();
      await page.getByRole("menuitem", { name: "Delete feedback" }).click();
      await page.getByRole("dialog", { name: "Delete feedback" }).getByRole("button", { name: "Delete" }).click();
    }

    test("deletes the report and goes back to the list without it", async () => {
      const { delete: del } = mockAdminFeedbackApi([adaReport()]);
      const { screen, router } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");
      await expect.element(pane(screen).getByText("The refill form forgets the station name.")).toBeVisible();

      await confirmDelete(screen);

      expect(del).toHaveBeenCalledWith("/admin/feedback/fb-ada");
      await expect.poll(() => router.currentRoute.value.name).toBe("admin-feedback");
      expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ title: "Ada's feedback deleted" }));
      await expect.element(screen.getByText("No report open")).toBeVisible();
      await expect.element(list(screen).getByRole("link", { name: /Ada Lovelace/ })).not.toBeInTheDocument();
    });

    test("stays on the report and says so when the delete fails", async () => {
      mockAdminFeedbackApi([adaReport()], { del: httpError(500) });
      const { screen, router } = await renderAdminFeedbackAt("/admin/feedback/fb-ada");
      await expect.element(pane(screen).getByText("The refill form forgets the station name.")).toBeVisible();

      await confirmDelete(screen);

      await expect
        .poll(() => toastAdd)
        .toHaveBeenCalledWith(expect.objectContaining({ title: "Couldn't delete the report", color: "error" }));
      expect(router.currentRoute.value.fullPath).toBe("/admin/feedback/fb-ada");
      await expect.element(pane(screen).getByText("The refill form forgets the station name.")).toBeVisible();
    });
  });
});
