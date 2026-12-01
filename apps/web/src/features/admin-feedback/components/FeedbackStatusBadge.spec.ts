import { describe, expect, test } from "vitest";
import { renderWithApp } from "@/test/renderWithApp.ts";
import FeedbackStatusBadge from "./FeedbackStatusBadge.vue";

/** The label always rides along with the colour, so status never relies on hue alone. */
describe("FeedbackStatusBadge", () => {
  test.each([
    ["PENDING", "Pending"],
    ["REVIEWED", "Reviewed"],
    ["RESOLVED", "Resolved"],
    ["CLOSED", "Closed"],
  ] as const)("labels %s as %s", async (status, label) => {
    const screen = renderWithApp(FeedbackStatusBadge, { props: { status } });

    await expect.element(screen.getByText(label, { exact: true })).toBeVisible();
  });
});
