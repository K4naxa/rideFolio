import { afterEach, describe, expect, test, vi } from "vitest";
import { computed, reactive, type ComputedRef } from "vue";
import type { ServiceBodyCreate, ServicePartSuggestion, UserProfile } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import ServicePartForm from "./ServicePartForm.vue";

afterEach(() => vi.restoreAllMocks());

function buildPart(values?: Partial<ServiceBodyCreate["parts"][number]>): ServiceBodyCreate["parts"][number] {
  return {
    rawPartName: values?.rawPartName ?? "Oil filter",
    canonicalPartId: values?.canonicalPartId,
    cost: values?.cost,
    notes: values?.notes,
    positions: values?.positions ?? [],
    productName: values?.productName,
  };
}

/**
 * ServicePartForm reads `availablePositions`/`partsList` via inject (real usage
 * provides them from ServiceRecordFormView) and formats cost through
 * useUserPreferences, so both are seeded here the way ServiceRecordFormView.spec.ts
 * and TimelineEntryRow.spec.ts do.
 */
function renderPart(
  part: ServiceBodyCreate["parts"][number] = buildPart(),
  options: { partsList?: ComputedRef<ServicePartSuggestion[]>; availablePositions?: ComputedRef<string[]> } = {},
) {
  const reactivePart = reactive(part);
  const onRemove = vi.fn();

  const screen = renderWithApp(ServicePartForm, {
    props: { part: reactivePart, onRemove },
    global: {
      provide: {
        partsList: options.partsList ?? computed(() => []),
        availablePositions: options.availablePositions ?? computed(() => []),
      },
    },
  });
  screen.queryClient.setQueryData(queryKeys.user.basicProfile, {
    preferences: { currency: "EUR" },
  } as UserProfile);

  return { screen, part: reactivePart, onRemove };
}

describe("ServicePartForm", () => {
  describe("Rendering", () => {
    test("shows the part's raw name", async () => {
      const { screen } = renderPart(buildPart({ rawPartName: "Brake pads" }));

      await expect.element(screen.getByText("Brake pads")).toBeVisible();
    });

    test("shows the product name when set", async () => {
      const { screen } = renderPart(buildPart({ productName: "Bosch WS10" }));

      await expect.element(screen.getByText("Bosch WS10")).toBeVisible();
      await expect.element(screen.getByText("No product set")).not.toBeInTheDocument();
    });

    test('falls back to "No product set" when the product name is missing', async () => {
      const { screen } = renderPart(buildPart({ productName: undefined }));

      await expect.element(screen.getByText("No product set")).toBeVisible();
    });

    test("shows the cost badge when a cost is set", async () => {
      const { screen } = renderPart(buildPart({ cost: 24.5 }));

      await expect.element(screen.getByText("24.5€")).toBeVisible();
    });

    test('falls back to "No cost" when the cost is missing', async () => {
      const { screen } = renderPart(buildPart({ cost: undefined }));

      await expect.element(screen.getByText("No cost")).toBeVisible();
    });

    test("keeps the detail fields collapsed by default", async () => {
      const { screen } = renderPart();

      await expect.element(screen.getByPlaceholder("Product name")).not.toBeInTheDocument();
    });
  });

  describe("Interactions", () => {
    test("opens the detail fields when the header is clicked", async () => {
      const { screen } = renderPart();

      await screen.getByText("Oil filter").click();

      await expect.element(screen.getByPlaceholder("Product name")).toBeVisible();
    });

    test("collapses again on a second click", async () => {
      const { screen } = renderPart();

      await screen.getByText("Oil filter").click();
      await expect.element(screen.getByPlaceholder("Product name")).toBeVisible();

      await screen.getByText("Oil filter").click();
      await expect.element(screen.getByPlaceholder("Product name")).not.toBeInTheDocument();
    });

    test("typing a product name updates the header preview", async () => {
      const { screen } = renderPart();

      await screen.getByText("Oil filter").click();
      await screen.getByPlaceholder("Product name").fill("Mann W712");

      await expect.element(screen.getByText("Mann W712")).toBeVisible();
    });

    test("emits 'remove' when the remove button is clicked", async () => {
      const { screen, onRemove } = renderPart();

      await screen.getByText("Oil filter").click();
      await screen.getByRole("button", { name: "Remove part" }).click();

      expect(onRemove).toHaveBeenCalledOnce();
    });
  });

  describe("Positions", () => {
    test("shows the positions field for a part the catalog marks positional", async () => {
      const partsList = computed<ServicePartSuggestion[]>(() => [
        {
          canonicalPartId: null,
          name: "Tire",
          normalizedName: "tire",
          positional: true,
          vehicleTypes: ["CAR"],
          lastUsed: null,
        },
      ]);
      const { screen } = renderPart(buildPart({ rawPartName: "Tire" }), {
        partsList,
        availablePositions: computed(() => ["FRONT_LEFT", "REAR_RIGHT"]),
      });

      await screen.getByText("Tire").click();

      await expect.element(screen.getByText("Positions", { exact: true })).toBeVisible();
    });

    test("hides the positions field for a part the catalog marks non-positional", async () => {
      const partsList = computed<ServicePartSuggestion[]>(() => [
        {
          canonicalPartId: null,
          name: "Oil filter",
          normalizedName: "oil filter",
          positional: false,
          vehicleTypes: ["CAR"],
          lastUsed: null,
        },
      ]);
      const { screen } = renderPart(buildPart({ rawPartName: "Oil filter" }), {
        partsList,
        availablePositions: computed(() => ["FRONT_LEFT", "REAR_RIGHT"]),
      });

      await screen.getByText("Oil filter").click();

      await expect.element(screen.getByText("Positions", { exact: true })).not.toBeInTheDocument();
    });

    test("treats an unlisted (user-created) part as positional by default", async () => {
      const { screen } = renderPart(buildPart({ rawPartName: "Homemade widget" }), {
        availablePositions: computed(() => ["FRONT"]),
      });

      await screen.getByText("Homemade widget").click();

      await expect.element(screen.getByText("Positions", { exact: true })).toBeVisible();
    });
  });
});
