import { describe, expect, test } from "vitest";
import type { App } from "vue";
import type { AdminFeedback } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAdminFeedback } from "@/test/admin-feedback-factories.ts";
import { buildImageAsset } from "../../../../tests/helpers/utils.ts";
import FeedbackListRow from "./FeedbackListRow.vue";

/** One report in the triage list: what it shows at a glance, and where it leads. */

// The row links to the report by name, so the route has to exist.
const feedbackItemRoute = {
  install(app: App) {
    app.config.globalProperties.$router.addRoute({
      path: "/admin/feedback/:feedbackId",
      name: "admin-feedback-item",
      component: { render: () => null },
    });
  },
};

function renderRow(values?: Partial<AdminFeedback>, selected?: boolean) {
  const item = buildAdminFeedback({
    id: "fb-1",
    message: "Fuel prices round to whole cents.",
    user: { id: "user-1", name: "Ada Lovelace", email: "ada@example.com", image: null },
    ...values,
  });
  return renderWithApp(FeedbackListRow, { props: { item, selected }, global: { plugins: [feedbackItemRoute] } });
}

describe("FeedbackListRow", () => {
  test("shows who sent it, the message, how long ago and its status", async () => {
    const screen = renderRow({ createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), status: "REVIEWED" });

    await expect.element(screen.getByText("Ada Lovelace")).toBeVisible();
    await expect.element(screen.getByText("Fuel prices round to whole cents.")).toBeVisible();
    await expect.element(screen.getByText("2 days ago")).toBeVisible();
    await expect.element(screen.getByText("Reviewed")).toBeVisible();
  });

  test("links to the report", async () => {
    const screen = renderRow();

    await expect.element(screen.getByRole("link")).toHaveAttribute("href", "/admin/feedback/fb-1");
  });

  test("counts the attachments, and leaves the count out when there are none", async () => {
    const withFiles = renderRow({ files: [buildImageAsset(), buildImageAsset()] });
    await expect.element(withFiles.getByLabelText("2 attachments")).toBeVisible();
    withFiles.unmount();

    const without = renderRow({ files: [] });
    await expect.element(without.getByText("Ada Lovelace")).toBeVisible();
    await expect.element(without.getByLabelText(/attachments/)).not.toBeInTheDocument();
  });

  test("marks itself as the open report only when selected", async () => {
    const selected = renderRow({}, true);
    await expect.element(selected.getByRole("link")).toHaveAttribute("aria-current", "page");
    selected.unmount();

    const other = renderRow({}, false);
    await expect.element(other.getByRole("link")).not.toHaveAttribute("aria-current");
  });
});
