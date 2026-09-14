import { describe, expect, test } from "vitest";
import { computed, effectScope, nextTick, ref, type Ref } from "vue";
import type { ServiceBodyCreate } from "@repo/validation";
import type { ServicePartSuggestion } from "@repo/validation";
import { normalizePartName } from "@repo/validation";
import { buildServicePartSuggestion } from "@/test/service-factories.ts";
import { useServiceRecordFormPartCleaner } from "./useServiceRecordFormPartCleaner.ts";
import type { useServicePartOptions } from "./useServicePartOptions.ts";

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
 * A minimal stand-in for useServicePartOptions's return shape, driven by plain
 * refs. `isReady` stays a mutable `ref` here (the real composable returns a
 * `ComputedRef`) so tests can flip it directly — it is cast back at the call
 * site below, since only `.value` is read there.
 */
function buildOptions(suggestions: ServicePartSuggestion[], positions: string[]) {
  const partsByName = computed(() => {
    const map = new Map<string, ServicePartSuggestion>();
    for (const part of suggestions) map.set(part.normalizedName, part);
    return map;
  });
  return {
    isReady: ref(true),
    partsByName,
    availableParts: computed(() => [] as ServicePartSuggestion[]),
    availablePositions: computed(() => positions),
  };
}

function asOptions(options: ReturnType<typeof buildOptions>): ReturnType<typeof useServicePartOptions> {
  return options as unknown as ReturnType<typeof useServicePartOptions>;
}

/**
 * The cleaner's watch is not `immediate`, mirroring real usage where the vehicle
 * type starts unset and only becomes something once a vehicle is picked. Tests
 * drive it the same way: set up on an unset type, then move to the real one.
 */
function setUpAndSelect(
  parts: Ref<ServiceBodyCreate["parts"]>,
  options: ReturnType<typeof buildOptions>,
  vehicleType: string,
) {
  const type = ref<string | undefined>(undefined);
  const scope = effectScope();
  scope.run(() => useServiceRecordFormPartCleaner(parts, type, asOptions(options)));
  type.value = vehicleType;
  return { type, scope };
}

describe("useServiceRecordFormPartCleaner", () => {
  test("drops a known part that is not valid for the new vehicle type", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([
      buildPart({ rawPartName: "Chain lube" }),
      buildPart({ rawPartName: "Oil filter" }),
    ]);
    const options = buildOptions(
      [
        buildServicePartSuggestion({ name: "Chain lube", vehicleTypes: ["MOTORCYCLE"] }),
        buildServicePartSuggestion({ name: "Oil filter", vehicleTypes: ["CAR"] }),
      ],
      [],
    );
    const { scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();

    expect(parts.value.map((p) => p.rawPartName)).toEqual(["Oil filter"]);
    scope.stop();
  });

  test("keeps a user-created part the catalog does not know about", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([buildPart({ rawPartName: "Homemade widget" })]);
    const options = buildOptions([], []);
    const { scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();

    expect(parts.value.map((p) => p.rawPartName)).toEqual(["Homemade widget"]);
    scope.stop();
  });

  test("strips positions that are no longer valid for the new vehicle type", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([
      buildPart({ rawPartName: "Tire", positions: ["FRONT_LEFT", "REAR_RIGHT"] }),
    ]);
    const options = buildOptions([], ["FRONT_LEFT"]);
    const { scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();

    expect(parts.value[0].positions).toEqual(["FRONT_LEFT"]);
    scope.stop();
  });

  test("leaves a part with no positions alone", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([buildPart({ rawPartName: "Oil filter", positions: [] })]);
    const options = buildOptions(
      [buildServicePartSuggestion({ name: "Oil filter", vehicleTypes: ["CAR"] })],
      ["FRONT_LEFT"],
    );
    const { scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();

    expect(parts.value[0].positions).toEqual([]);
    scope.stop();
  });

  test("does nothing while the catalog is not ready yet", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([buildPart({ rawPartName: "Chain lube" })]);
    const options = buildOptions(
      [buildServicePartSuggestion({ name: "Chain lube", vehicleTypes: ["MOTORCYCLE"] })],
      [],
    );
    options.isReady.value = false;
    const { scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();

    expect(parts.value.map((p) => p.rawPartName)).toEqual(["Chain lube"]);
    scope.stop();
  });

  test("does nothing while the vehicle type stays unset", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([buildPart({ rawPartName: "Chain lube" })]);
    const options = buildOptions(
      [buildServicePartSuggestion({ name: "Chain lube", vehicleTypes: ["MOTORCYCLE"] })],
      [],
    );
    const vehicleType = ref<string | undefined>(undefined);
    const scope = effectScope();
    scope.run(() => useServiceRecordFormPartCleaner(parts, vehicleType, asOptions(options)));
    await nextTick();

    expect(parts.value.map((p) => p.rawPartName)).toEqual(["Chain lube"]);
    scope.stop();
  });

  test("re-runs when the vehicle type changes again", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([
      buildPart({ rawPartName: "Chain lube" }),
      buildPart({ rawPartName: "Oil filter" }),
    ]);
    const options = buildOptions(
      [
        buildServicePartSuggestion({ name: "Chain lube", vehicleTypes: ["MOTORCYCLE"] }),
        buildServicePartSuggestion({ name: "Oil filter", vehicleTypes: ["CAR"] }),
      ],
      [],
    );
    const { type, scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();
    expect(parts.value.map((p) => p.rawPartName)).toEqual(["Oil filter"]);

    type.value = "MOTORCYCLE";
    await nextTick();
    // Chain lube is already gone — only Oil filter is left to drop this time.
    expect(parts.value.map((p) => p.rawPartName)).toEqual([]);
    scope.stop();
  });

  test("normalizes the raw part name before looking it up in the catalog", async () => {
    const parts = ref<ServiceBodyCreate["parts"]>([buildPart({ rawPartName: "  Oil-Filter  " })]);
    const options = buildOptions(
      [buildServicePartSuggestion({ name: "oil filter", vehicleTypes: ["MOTORCYCLE"] })],
      [],
    );
    expect(normalizePartName("  Oil-Filter  ")).toBe("oil filter");
    const { scope } = setUpAndSelect(parts, options, "CAR");
    await nextTick();

    expect(parts.value).toEqual([]);
    scope.stop();
  });
});
