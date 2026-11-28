import { afterEach, describe, expect, test, vi } from "vitest";
import type { TimelineItem, UserProfile } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildServiceEvent, buildRefillEvent, buildTodoEvent } from "@/test/timeline-factories.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { useModalStore } from "@/stores/modal.ts";
import TimelineEntryRow from "./TimelineEntryRow.vue";

/**
 * What each event type puts in the headline, the icon-led details and the
 * trailing numbers; how the button is named and described; and which dialog
 * it opens.
 *
 * Layout is not covered. Consumption is painted twice (details line on a phone,
 * its own column from lg) with CSS hiding one, so `.first()` just picks a copy.
 */

afterEach(() => vi.restoreAllMocks());

/** Seeds the profile so `useUserPreferences` resolves a currency instead of "undefined". */
function renderRow(item: TimelineItem, props: Record<string, unknown> = {}) {
  const screen = renderWithApp(TimelineEntryRow, { props: { item, ...props } });
  screen.queryClient.setQueryData(queryKeys.user.basicProfile, {
    preferences: { currency: "EUR" },
  } as UserProfile);
  return screen;
}

describe("TimelineEntryRow", () => {
  describe("refill", () => {
    test("is named by its type and volume", async () => {
      const screen = renderRow(buildRefillEvent());

      await expect.element(screen.getByRole("button", { name: "Refill: 45.5 L" })).toBeVisible();
    });

    test("prints the odometer, consumption and cost", async () => {
      const screen = renderRow(buildRefillEvent({ cost: 78.1 }));

      await expect.element(screen.getByText("12,345 km")).toBeVisible();
      await expect.element(screen.getByText("6.4 l/100km").first()).toBeInTheDocument();
      await expect.element(screen.getByText("78.10 €")).toBeVisible();
    });

    test("describes consumption once, whichever copy is painted", async () => {
      const screen = renderRow(buildRefillEvent({ cost: 78.1 }));

      const button = screen.getByRole("button");
      await expect.element(button).toHaveAccessibleDescription(/Odometer 12,345 km/);
      await expect.element(button).toHaveAccessibleDescription(/Consumption 6\.4 l\/100km/);
      await expect.element(button).toHaveAccessibleDescription(/Cost 78\.10 €/);
      // Only the sr-only node carries the word; the painted copies are aria-hidden.
      expect(button.element().getAttribute("aria-describedby")!.split(" ")).toHaveLength(3);
    });

    test("a first refill has no consumption yet, so none is printed or described", async () => {
      const screen = renderRow(buildRefillEvent({ consumption: null }));

      await expect.element(screen.getByText("6.4 l/100km")).not.toBeInTheDocument();
      await expect.element(screen.getByRole("button")).not.toHaveAccessibleDescription(/Consumption/);
    });

    test("omits the odometer when the refill was logged without one", async () => {
      const screen = renderRow(buildRefillEvent({ odometer: { value: null, unit: "km", type: "DISTANCE" } }));

      await expect.element(screen.getByText("12,345 km")).not.toBeInTheDocument();
      await expect.element(screen.getByText("45.5 L")).toBeVisible();
    });
  });

  describe("service", () => {
    test("is named by its type and title", async () => {
      const screen = renderRow(buildServiceEvent({ title: "Carburettor rebuild" }));

      await expect.element(screen.getByRole("button", { name: "Service: Carburettor rebuild" })).toBeVisible();
    });

    test("prints the odometer, the provider and the part count", async () => {
      const screen = renderRow(buildServiceEvent({ serviceProvider: "Halland Motors", partCount: 4 }));

      await expect.element(screen.getByText("148,240 km")).toBeVisible();
      await expect.element(screen.getByText("Halland Motors")).toBeVisible();
      await expect.element(screen.getByText("4 parts")).toBeVisible();
    });

    test("counts a single part in the singular", async () => {
      const screen = renderRow(buildServiceEvent({ partCount: 1 }));

      await expect.element(screen.getByText("1 part", { exact: true })).toBeVisible();
    });

    test("says nothing about parts when none were logged", async () => {
      const screen = renderRow(buildServiceEvent({ partCount: 0 }));

      await expect.element(screen.getByText(/part/)).not.toBeInTheDocument();
    });

    test("drops the provider from self-serviced work", async () => {
      const screen = renderRow(buildServiceEvent({ serviceProvider: null }));

      await expect.element(screen.getByText("Halland Motors")).not.toBeInTheDocument();
    });
  });

  describe("completed todo", () => {
    test("reads as done, not cancelled — no strike-through", async () => {
      const screen = renderRow(buildTodoEvent({ title: "Order new wiper blades" }));

      await expect.element(screen.getByRole("button", { name: "Todo: Order new wiper blades" })).toBeVisible();
      await expect.element(screen.getByText("Completed")).toBeVisible();
      await expect.element(screen.getByText("Order new wiper blades")).not.toHaveClass("line-through");
    });

    test("carries no cost, only its completion date", async () => {
      const date = new Date("2026-06-18T09:55:00Z");
      const screen = renderRow(buildTodoEvent({ timestamp: date }));

      await expect.element(screen.getByText("€")).not.toBeInTheDocument();
      await expect.element(screen.getByRole("button").element().querySelector("time")!).toHaveAttribute(
        "datetime",
        date.toISOString(),
      );
    });
  });

  describe("the vehicle name", () => {
    test("is shown when the list spans several vehicles", async () => {
      const screen = renderRow(buildRefillEvent(), { vehicleName: "Volvo V60" });

      await expect.element(screen.getByText("Volvo V60")).toBeVisible();
      await expect.element(screen.getByRole("button")).toHaveAccessibleDescription(/^Volvo V60/);
    });

    test("is omitted on a single-vehicle list", async () => {
      const screen = renderRow(buildRefillEvent());

      await expect.element(screen.getByText("Volvo V60")).not.toBeInTheDocument();
    });
  });

  describe("opening the details", () => {
    test("a refill opens the refill dialog", async () => {
      const item = buildRefillEvent();
      const screen = renderRow(item);

      await screen.getByRole("button").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("refillDetails", item.id);
    });

    test("a service opens the service dialog", async () => {
      const item = buildServiceEvent();
      const screen = renderRow(item);

      await screen.getByRole("button").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("serviceDetails", item.id);
    });

    test("a completed todo opens the todo dialog", async () => {
      const item = buildTodoEvent();
      const screen = renderRow(item);

      await screen.getByRole("button").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("todoDetails", item.id);
    });
  });
});
