import { describe, expect, test } from "vitest";
import { createApp, effectScope } from "vue";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { buildServicePartCatalog, buildServicePartSuggestion } from "@/test/service-factories.ts";
import { useServicePartOptions } from "./useServicePartOptions.ts";

/**
 * useServicePartOptions calls useQuery, which needs an injected QueryClient.
 * Rather than mocking the queries module, seed a real QueryClient's cache
 * (as renderWithApp's callers do) and give the composable an app context to
 * inject from — no DOM/component mount required for this.
 *
 * useQuery also registers an `onScopeDispose` cleanup, which needs an active
 * effect scope to attach to (a mounted component provides one implicitly;
 * here there is no component, so an explicit `effectScope` stands in for it —
 * without it Vue warns on every call and the cleanup is silently dropped).
 */
function withCatalog<T>(
  values: {
    catalog?: ReturnType<typeof buildServicePartCatalog>;
    suggestions?: ReturnType<typeof buildServicePartSuggestion>[];
  },
  run: (options: ReturnType<typeof useServicePartOptions>) => T,
): T {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (values.catalog) queryClient.setQueryData(queryKeys.services.parts.catalog, values.catalog);
  queryClient.setQueryData(queryKeys.services.parts.suggestions, values.suggestions ?? []);

  const app = createApp({});
  app.use(VueQueryPlugin, { queryClient });

  const scope = effectScope();
  const result = scope.run(() => app.runWithContext(() => run(useServicePartOptions(() => vehicleTypeForTest))))!;
  scope.stop();
  return result;
}

// Set per-test just before calling withCatalog, since the getter above is captured by reference.
let vehicleTypeForTest: string | undefined;

describe("useServicePartOptions", () => {
  test("is not ready until the catalog has loaded", () => {
    vehicleTypeForTest = "CAR";
    const isReady = withCatalog({}, (options) => options.isReady.value);

    expect(isReady).toBe(false);
  });

  test("becomes ready once the catalog resolves", () => {
    vehicleTypeForTest = "CAR";
    const isReady = withCatalog({ catalog: buildServicePartCatalog() }, (options) => options.isReady.value);

    expect(isReady).toBe(true);
  });

  test("suggestions take priority over a catalog entry with the same normalized name", () => {
    vehicleTypeForTest = "CAR";
    const part = withCatalog(
      {
        catalog: buildServicePartCatalog({
          parts: [buildServicePartSuggestion({ name: "Oil Filter", canonicalPartId: "catalog-id" })],
        }),
        suggestions: [buildServicePartSuggestion({ name: "oil filter", canonicalPartId: "suggestion-id" })],
      },
      (options) => options.partsByName.value.get("oil filter"),
    );

    expect(part?.canonicalPartId).toBe("suggestion-id");
  });

  test("merges catalog entries that suggestions did not already cover", () => {
    vehicleTypeForTest = "CAR";
    const names = withCatalog(
      {
        catalog: buildServicePartCatalog({ parts: [buildServicePartSuggestion({ name: "Brake pads" })] }),
        suggestions: [buildServicePartSuggestion({ name: "Oil filter" })],
      },
      (options) => [...options.partsByName.value.keys()],
    );

    expect(names.sort()).toEqual(["brake pads", "oil filter"]);
  });

  test("filters available parts down to the given vehicle type", () => {
    vehicleTypeForTest = "CAR";
    const names = withCatalog(
      {
        catalog: buildServicePartCatalog({
          parts: [
            buildServicePartSuggestion({ name: "Oil filter", vehicleTypes: ["CAR"] }),
            buildServicePartSuggestion({ name: "Chain lube", vehicleTypes: ["MOTORCYCLE"] }),
          ],
        }),
      },
      (options) => options.availableParts.value.map((p) => p.name),
    );

    expect(names).toEqual(["Oil filter"]);
  });

  test("returns no available parts when there is no vehicle type yet", () => {
    vehicleTypeForTest = undefined;
    const parts = withCatalog({ catalog: buildServicePartCatalog() }, (options) => options.availableParts.value);

    expect(parts).toEqual([]);
  });

  test("looks up available positions from the catalog for the given vehicle type", () => {
    vehicleTypeForTest = "CAR";
    const positions = withCatalog(
      { catalog: buildServicePartCatalog({ positionsByVehicleType: { CAR: ["FRONT_LEFT", "REAR_RIGHT"] } }) },
      (options) => options.availablePositions.value,
    );

    expect(positions).toEqual(["FRONT_LEFT", "REAR_RIGHT"]);
  });

  test("returns no positions for a vehicle type absent from the catalog", () => {
    vehicleTypeForTest = "TRACTOR";
    const positions = withCatalog(
      { catalog: buildServicePartCatalog({ positionsByVehicleType: { CAR: ["FRONT"] } }) },
      (options) => options.availablePositions.value,
    );

    expect(positions).toEqual([]);
  });
});
