import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { computed, h, reactive } from "vue";
import type { ServiceBodyCreate, UserProfile } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import ServicePartsFormSection from "./ServicePartsFormSection.vue";

afterEach(() => vi.restoreAllMocks());

/**
 * ServicePartsFormSection owns `formParts` as a `v-model` and reads `partsList`
 * via inject (real usage provides it from ServiceRecordFormView). A thin harness
 * mirrors that: it owns the reactive list itself, the same way the real form does.
 */
function renderSection(initialParts: ServiceBodyCreate["parts"] = []) {
  const state = reactive({ parts: initialParts });

  const Harness = {
    setup() {
      return () =>
        h(ServicePartsFormSection, {
          formParts: state.parts,
          "onUpdate:formParts": (value: ServiceBodyCreate["parts"]) => {
            state.parts = value;
          },
        });
    },
  };

  const screen = renderWithApp(Harness, {
    global: { provide: { partsList: computed(() => []), availablePositions: computed(() => []) } },
  });
  screen.queryClient.setQueryData(queryKeys.user.basicProfile, {
    preferences: { currency: "EUR" },
  } as UserProfile);

  return { screen, state };
}

describe("ServicePartsFormSection", () => {
  describe("Empty state", () => {
    test("shows an empty state when there are no parts", async () => {
      const { screen } = renderSection([]);

      await expect.element(screen.getByText("No parts added yet")).toBeVisible();
    });

    test("hides the empty state once a part exists", async () => {
      const { screen } = renderSection([
        {
          rawPartName: "Oil filter",
          positions: [],
          canonicalPartId: undefined,
          cost: undefined,
          notes: undefined,
          productName: undefined,
        },
      ]);

      await expect.element(screen.getByText("No parts added yet")).not.toBeInTheDocument();
    });
  });

  describe("Adding a part", () => {
    test("clicking Add appends a part with the typed name", async () => {
      const { screen, state } = renderSection([]);

      await screen.getByPlaceholder("What parts were serviced?").fill("Spark plugs");
      await screen.getByRole("button", { name: "Add" }).click();

      expect(state.parts.map((p) => p.rawPartName)).toEqual(["Spark plugs"]);
      await expect.element(screen.getByText("Spark plugs")).toBeVisible();
    });

    test("clears the input after adding a part", async () => {
      const { screen } = renderSection([]);
      const input = screen.getByPlaceholder("What parts were serviced?");

      await input.fill("Spark plugs");
      await screen.getByRole("button", { name: "Add" }).click();

      await expect.element(input).toHaveValue("");
    });

    // The Add button is disabled while blank (covered below), but Enter submits
    // straight from the input regardless — the whitespace-only guard is what stops it.
    test("pressing Enter with only whitespace typed adds nothing", async () => {
      const { screen, state } = renderSection([]);

      await screen.getByPlaceholder("What parts were serviced?").fill("   ");
      await userEvent.keyboard("{Enter}");

      expect(state.parts).toEqual([]);
    });

    test("disables the Add button while the input is empty", async () => {
      const { screen } = renderSection([]);

      await expect.element(screen.getByRole("button", { name: "Add" })).toBeDisabled();

      await screen.getByPlaceholder("What parts were serviced?").fill("Spark plugs");
      await expect.element(screen.getByRole("button", { name: "Add" })).toBeEnabled();
    });

    test("trims surrounding whitespace off the typed name", async () => {
      const { screen, state } = renderSection([]);

      await screen.getByPlaceholder("What parts were serviced?").fill("  Spark plugs  ");
      await screen.getByRole("button", { name: "Add" }).click();

      expect(state.parts.map((p) => p.rawPartName)).toEqual(["Spark plugs"]);
    });

    test("appends rather than replaces when adding a second part", async () => {
      const { screen, state } = renderSection([]);

      await screen.getByPlaceholder("What parts were serviced?").fill("Spark plugs");
      await screen.getByRole("button", { name: "Add" }).click();
      await screen.getByPlaceholder("What parts were serviced?").fill("Oil filter");
      await screen.getByRole("button", { name: "Add" }).click();

      expect(state.parts.map((p) => p.rawPartName)).toEqual(["Spark plugs", "Oil filter"]);
    });
  });

  describe("Removing a part", () => {
    function partsList(names: string[]): ServiceBodyCreate["parts"] {
      return names.map((rawPartName) => ({
        rawPartName,
        positions: [],
        canonicalPartId: undefined,
        cost: undefined,
        notes: undefined,
        productName: undefined,
      }));
    }

    test("removing a part takes it out of the list", async () => {
      const { screen, state } = renderSection(partsList(["Oil filter", "Spark plugs"]));

      await screen.getByText("Oil filter").click();
      await screen.getByRole("button", { name: "Remove part" }).first().click();

      expect(state.parts.map((p) => p.rawPartName)).toEqual(["Spark plugs"]);
      await expect.element(screen.getByText("Oil filter")).not.toBeInTheDocument();
    });

    test("removing the only part brings back the empty state", async () => {
      const { screen, state } = renderSection(partsList(["Oil filter"]));

      await screen.getByText("Oil filter").click();
      await screen.getByRole("button", { name: "Remove part" }).click();

      expect(state.parts).toEqual([]);
      await expect.element(screen.getByText("No parts added yet")).toBeVisible();
    });
  });
});
