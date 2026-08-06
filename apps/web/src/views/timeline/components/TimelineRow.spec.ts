import { afterEach, describe, expect, test, vi } from "vitest";
import type { TimelineItem, UserProfile } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import {
  buildMaintenanceEvent,
  buildParts,
  buildRefillEvent,
  buildTodoEvent,
} from "@/test/timeline-factories.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { useModalStore } from "@/stores/modal.ts";
import { formatDate, formatDateTime } from "@/lib/utils/date.ts";
import TimelineRow from "@/views/timeline/components/TimelineRow.vue";

/**
 * The row gives every event type the same skeleton and fills the slots per type,
 * so that is what these cover: what a refill, a service and a completed todo put
 * in the headline, the metadata strip and the two numeric columns — and which
 * dialog each one opens.
 *
 * Layout is deliberately not covered. The tag, vehicle name, metric and cost are
 * each rendered twice — desktop columns and the phone's fold-in — with CSS
 * dropping one pair, so `.first()` below just picks a copy. Which one is painted
 * at which width is Tailwind's business, not the component's.
 */

afterEach(() => vi.restoreAllMocks());

/**
 * Costs print in the user's currency, which the row reads through
 * `useUserPreferences` — with no profile in the cache every price would render
 * as "84.18 undefined". Seeding the real query lets the real composable run.
 */
function renderRow(item: TimelineItem, props: Record<string, unknown> = {}) {
  const screen = renderWithApp(TimelineRow, { props: { item, ...props } });
  screen.queryClient.setQueryData(queryKeys.user.basicProfile, {
    preferences: { currency: "EUR" },
  } as UserProfile);
  return screen;
}

describe("TimelineRow", () => {
  describe("refill", () => {
    test("leads with the volume, tagged as a refill", async () => {
      const screen = renderRow(buildRefillEvent());

      await expect.element(screen.getByText("45.5 L")).toBeVisible();
      await expect.element(screen.getByText("Refill").first()).toBeInTheDocument();
    });

    test("prints the odometer and the fill kind as metadata", async () => {
      const screen = renderRow(buildRefillEvent({ fullRefill: true }));

      await expect.element(screen.getByText("12,345 km")).toBeVisible();
      await expect.element(screen.getByText("Full tank")).toBeVisible();
    });

    test("calls a partial fill what it is", async () => {
      const screen = renderRow(buildRefillEvent({ fullRefill: false }));

      await expect.element(screen.getByText("Partial fill")).toBeVisible();
      await expect.element(screen.getByText("Full tank")).not.toBeInTheDocument();
    });

    test("flags a refill that follows a missed one", async () => {
      const screen = renderRow(buildRefillEvent({ skippedRefill: true }));

      await expect.element(screen.getByText("Missed prior")).toBeVisible();
    });

    test("says nothing about missed refills when none were", async () => {
      const screen = renderRow(buildRefillEvent({ skippedRefill: false }));

      await expect.element(screen.getByText("Missed prior")).not.toBeInTheDocument();
    });

    test("carries consumption as its metric and the total as its cost", async () => {
      const screen = renderRow(buildRefillEvent({ costTotal: 78.1 }));

      await expect.element(screen.getByText("6.4 l/100km").first()).toBeInTheDocument();
      await expect.element(screen.getByText("78.10 €").first()).toBeInTheDocument();
    });

    test("a first refill has no consumption yet, so the metric stays a dash", async () => {
      const screen = renderRow(buildRefillEvent({ consumption: null }));

      await expect.element(screen.getByText("6.4 l/100km")).not.toBeInTheDocument();
      await expect.element(screen.getByText("—")).toBeInTheDocument();
    });

    test("omits the odometer when the refill was logged without one", async () => {
      const screen = renderRow(
        buildRefillEvent({ odometer: { value: null, unit: "km", type: "DISTANCE" } }),
      );

      await expect.element(screen.getByText("12,345 km")).not.toBeInTheDocument();
      await expect.element(screen.getByText("Full tank")).toBeVisible();
    });
  });

  describe("maintenance", () => {
    test("leads with the title, tagged as a service", async () => {
      const screen = renderRow(buildMaintenanceEvent({ title: "Brake fluid flush" }));

      await expect.element(screen.getByText("Brake fluid flush")).toBeVisible();
      await expect.element(screen.getByText("Service").first()).toBeInTheDocument();
    });

    test("prints the odometer, the provider and the part count", async () => {
      const screen = renderRow(
        buildMaintenanceEvent({ serviceProvider: "Halland Motors", parts: buildParts(4) }),
      );

      await expect.element(screen.getByText("148,240 km")).toBeVisible();
      await expect.element(screen.getByText("Halland Motors")).toBeVisible();
      await expect.element(screen.getByText("4 parts")).toBeVisible();
    });

    test("counts a single part in the singular", async () => {
      const screen = renderRow(buildMaintenanceEvent({ parts: buildParts(1) }));

      await expect.element(screen.getByText("1 part", { exact: true })).toBeVisible();
    });

    test("says nothing about parts when none were logged", async () => {
      const screen = renderRow(buildMaintenanceEvent({ parts: [] }));

      await expect.element(screen.getByText(/part/)).not.toBeInTheDocument();
    });

    test("drops the provider from self-serviced work", async () => {
      const screen = renderRow(buildMaintenanceEvent({ serviceProvider: null }));

      await expect.element(screen.getByText("Halland Motors")).not.toBeInTheDocument();
    });

    test("has no characteristic measure, so the metric stays a dash", async () => {
      const screen = renderRow(buildMaintenanceEvent({ costTotal: 312.4 }));

      await expect.element(screen.getByText("312.40 €").first()).toBeInTheDocument();
      await expect.element(screen.getByText("—")).toBeInTheDocument();
    });

    test("keeps the empty column out of the screen reader's way", async () => {
      const screen = renderRow(buildMaintenanceEvent());

      await expect.element(screen.getByText("—")).toHaveAttribute("aria-hidden", "true");
    });
  });

  describe("completed todo", () => {
    test("strikes the headline through — it reads as history, not a record", async () => {
      const screen = renderRow(buildTodoEvent({ title: "Order new wiper blades" }));

      await expect.element(screen.getByText("Order new wiper blades")).toHaveClass("line-through");
    });

    test("prints when it was done", async () => {
      const date = new Date("2026-06-18T09:55:00Z");
      const screen = renderRow(buildTodoEvent({ completedDate: date }));

      await expect.element(screen.getByText(`Done ${formatDate(date)}`)).toBeVisible();
    });

    test("reports Done as its metric and carries no cost", async () => {
      const screen = renderRow(buildTodoEvent());

      await expect.element(screen.getByText("Done", { exact: true }).first()).toBeInTheDocument();
      await expect.element(screen.getByText("—")).toBeInTheDocument();
    });
  });

  describe("the vehicle name", () => {
    test("is shown when the list spans several vehicles", async () => {
      const screen = renderRow(buildRefillEvent(), { vehicleName: "Volvo V60" });

      await expect.element(screen.getByText("Volvo V60").first()).toBeInTheDocument();
    });

    test("is omitted on a single-vehicle list", async () => {
      const screen = renderRow(buildRefillEvent());

      await expect.element(screen.getByText("Volvo V60")).not.toBeInTheDocument();
    });
  });

  // The visual columns spell out a sentence a screen reader would otherwise get
  // as four disconnected fragments.
  describe("accessible label", () => {
    test("names the type, the headline, the vehicle and the moment", async () => {
      const date = new Date("2026-07-12T15:24:00Z");
      const screen = renderRow(buildRefillEvent({ date }), { vehicleName: "Volvo V60" });

      await expect
        .element(
          screen.getByRole("button", {
            name: `Refill, 45.5 L, Volvo V60, ${formatDateTime(date)}`,
          }),
        )
        .toBeVisible();
    });

    test("leaves the vehicle out when the list has not resolved one", async () => {
      const date = new Date("2026-07-12T15:24:00Z");
      const screen = renderRow(buildMaintenanceEvent({ date, title: "Carburettor rebuild" }));

      await expect
        .element(
          screen.getByRole("button", {
            name: `Service, Carburettor rebuild, ${formatDateTime(date)}`,
          }),
        )
        .toBeVisible();
    });
  });

  describe("opening the details", () => {
    test("a refill opens the refill dialog", async () => {
      const item = buildRefillEvent();
      const screen = renderRow(item);

      await screen.getByRole("button").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("refillDetails", item.data.id);
    });

    test("a service opens the maintenance dialog", async () => {
      const item = buildMaintenanceEvent();
      const screen = renderRow(item);

      await screen.getByRole("button").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("maintenanceDetails", item.data.id);
    });

    test("a completed todo opens the todo dialog", async () => {
      const item = buildTodoEvent();
      const screen = renderRow(item);

      await screen.getByRole("button").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("todoDetails", item.data.id);
    });
  });
});
