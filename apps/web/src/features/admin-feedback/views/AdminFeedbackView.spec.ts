import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { AdminFeedback } from "@repo/validation";
import { buildAdminFeedback } from "@/test/admin-feedback-factories.ts";
import { httpError } from "@/test/admin-users-api-mock.ts";
import { mockAdminFeedbackApi, renderAdminFeedbackAt } from "@/test/renderAdminFeedback.ts";

/**
 * The triage list against the real query and route tree: what it lists, how
 * the status tabs, search and sort narrow it, and how opening a report puts it
 * in the right pane on desktop and in place of the list on phones. The report
 * itself is AdminFeedbackDetailView.spec.ts's.
 */

afterEach(() => vi.restoreAllMocks());

const HOUR = 60 * 60 * 1000;

// Newest first, the order the API sends.
const REPORTS: AdminFeedback[] = [
  buildAdminFeedback({
    id: "fb-ada",
    status: "PENDING",
    message: "The refill form forgets the station name.",
    createdAt: new Date(Date.now() - HOUR),
    user: { id: "u-ada", name: "Ada Lovelace", email: "ada@example.com", image: null },
  }),
  buildAdminFeedback({
    id: "fb-grace",
    status: "REVIEWED",
    message: "Dark mode charts are hard to read.",
    createdAt: new Date(Date.now() - 2 * HOUR),
    user: { id: "u-grace", name: "Grace Hopper", email: "grace@navy.example", image: null },
  }),
  buildAdminFeedback({
    id: "fb-alan",
    status: "PENDING",
    message: "Please add tyre pressure logs.",
    createdAt: new Date(Date.now() - 3 * HOUR),
    user: { id: "u-alan", name: "Alan Turing", email: "alan@example.com", image: null },
  }),
];

type Screen = Awaited<ReturnType<typeof renderAdminFeedbackAt>>["screen"];

const list = (screen: Screen) => screen.getByRole("region", { name: "Feedback", exact: true });
const details = (screen: Screen) => screen.getByRole("region", { name: "Feedback details" });

/** The sender of each row, top to bottom. */
function rowSenders(screen: Screen) {
  const names = REPORTS.map((r) => r.user.name);
  return list(screen)
    .getByRole("link")
    .elements()
    .map((row) => names.find((name) => row.textContent?.includes(name)));
}

describe("AdminFeedbackView", () => {
  describe("desktop", () => {
    beforeEach(async () => {
      await page.viewport(1280, 900);
    });

    test("lists every report, newest first, with a count underneath", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await expect.element(list(screen).getByRole("link", { name: /Ada Lovelace/ })).toBeVisible();
      expect(rowSenders(screen)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
      await expect.element(screen.getByText("3 reports · newest first")).toBeVisible();
      await expect.element(screen.getByText("No report open")).toBeVisible();
    });

    test("counts each status on its tab", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await expect.element(screen.getByRole("tab", { name: /^All/ })).toHaveTextContent("3");
      await expect.element(screen.getByRole("tab", { name: /^Pending/ })).toHaveTextContent("2");
      await expect.element(screen.getByRole("tab", { name: /^Reviewed/ })).toHaveTextContent("1");
      await expect.element(screen.getByRole("tab", { name: /^Resolved/ })).toHaveTextContent("0");
      await expect.element(screen.getByRole("tab", { name: /^Closed/ })).toHaveTextContent("0");
    });

    test("shows skeleton rows while the reports load", async () => {
      mockAdminFeedbackApi([], { list: new Promise<never>(() => {}) });
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await expect.element(screen.getByText("Loading feedback")).toBeInTheDocument();
      await expect.element(list(screen).getByRole("link")).not.toBeInTheDocument();
    });

    test("offers a retry when the reports fail to load", async () => {
      const { get } = mockAdminFeedbackApi([], { list: httpError(500) });
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await expect.element(screen.getByText("Couldn't load feedback")).toBeVisible();

      get.mockResolvedValue({ data: REPORTS });
      await screen.getByRole("button", { name: "Retry" }).click();

      await expect.element(list(screen).getByRole("link", { name: /Ada Lovelace/ })).toBeVisible();
    });

    test("narrows the list to one status from its tab", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await screen.getByRole("tab", { name: /^Pending/ }).click();

      await expect.element(list(screen).getByRole("link", { name: /Grace Hopper/ })).not.toBeInTheDocument();
      expect(rowSenders(screen)).toEqual(["Ada Lovelace", "Alan Turing"]);
      await expect.element(screen.getByText("2 reports · newest first")).toBeVisible();
    });

    test("says so when no report has the chosen status", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await screen.getByRole("tab", { name: /^Resolved/ }).click();

      await expect.element(screen.getByText("Nothing here")).toBeVisible();
      await expect.element(screen.getByText("No reports have this status.")).toBeVisible();
    });

    test.each([
      ["the message", "tyre pressure", "Alan Turing"],
      ["the sender's name", "grace", "Grace Hopper"],
      ["the sender's email", "ada@example", "Ada Lovelace"],
    ])("searches %s, ignoring case", async (_what, query, match) => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");
      await expect.element(list(screen).getByRole("link").first()).toBeVisible();

      await screen.getByRole("textbox", { name: "Search feedback" }).fill(`  ${query.toUpperCase()} `);

      await expect.poll(() => rowSenders(screen)).toEqual([match]);
      await expect.element(screen.getByText("1 report · newest first")).toBeVisible();
    });

    test("offers to clear a search that matches nothing", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");
      const search = screen.getByRole("textbox", { name: "Search feedback" });

      await search.fill("carburettor");

      await expect.element(screen.getByText("No feedback matches")).toBeVisible();

      await screen.getByRole("button", { name: "Clear search" }).click();

      await expect.element(search).toHaveValue("");
      await expect.poll(() => rowSenders(screen)).toHaveLength(3);
    });

    test("sorts oldest first", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");
      await expect.element(list(screen).getByRole("link").first()).toBeVisible();

      await screen.getByRole("combobox", { name: "Sort" }).click();
      await page.getByRole("option", { name: "Oldest first" }).click();

      await expect.poll(() => rowSenders(screen)).toEqual(["Alan Turing", "Grace Hopper", "Ada Lovelace"]);
      await expect.element(screen.getByText("3 reports · oldest first")).toBeVisible();
    });

    test("opens a report in the pane beside the list, and marks its row", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen, router } = await renderAdminFeedbackAt("/admin/feedback");

      await list(screen)
        .getByRole("link", { name: /Grace Hopper/ })
        .click();

      await expect.poll(() => router.currentRoute.value.fullPath).toBe("/admin/feedback/fb-grace");
      await expect.element(details(screen).getByText("Dark mode charts are hard to read.")).toBeVisible();
      await expect
        .element(list(screen).getByRole("link", { name: /Grace Hopper/ }))
        .toHaveAttribute("aria-current", "page");
      await expect
        .element(list(screen).getByRole("link", { name: /Ada Lovelace/ }))
        .not.toHaveAttribute("aria-current");
    });

    test("keeps the search and tab while moving between reports", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");
      await screen.getByRole("tab", { name: /^Pending/ }).click();
      await screen.getByRole("textbox", { name: "Search feedback" }).fill("alan");

      await list(screen)
        .getByRole("link", { name: /Alan Turing/ })
        .click();
      await expect.element(details(screen).getByText("Please add tyre pressure logs.")).toBeVisible();

      await expect.element(screen.getByRole("textbox", { name: "Search feedback" })).toHaveValue("alan");
      await expect.element(screen.getByRole("tab", { name: /^Pending/ })).toHaveAttribute("aria-selected", "true");
      expect(rowSenders(screen)).toEqual(["Alan Turing"]);
    });
  });

  describe("mobile", () => {
    // The viewport outlives a test, so set the phone size back after the desktop block.
    beforeEach(async () => {
      await page.viewport(414, 896);
    });

    test("is the list alone until a report opens, which then replaces it", async () => {
      mockAdminFeedbackApi(REPORTS);
      const { screen } = await renderAdminFeedbackAt("/admin/feedback");

      await expect.element(list(screen).getByRole("link", { name: /Ada Lovelace/ })).toBeVisible();
      await expect.element(details(screen)).not.toBeInTheDocument();
      await expect.element(screen.getByText("3 reports · newest first")).not.toBeInTheDocument();

      await list(screen)
        .getByRole("link", { name: /Ada Lovelace/ })
        .click();

      await expect.element(screen.getByText("The refill form forgets the station name.")).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Search feedback" })).not.toBeInTheDocument();
      await expect.element(screen.getByRole("button", { name: "Mark reviewed" })).toBeVisible();
    });
  });
});
