import { computed, type Ref } from "vue";
import type { FilterOption } from "@/components/app/toolbar/toolbarSurface.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";

/** The vehicle button's label, for one selection or many: it names the value, not "Vehicle". */
export function vehicleFilterSummary(ids: readonly string[], nameOf: (id: string) => string | undefined) {
  if (ids.length === 0) return "All vehicles";
  if (ids.length === 1) return nameOf(ids[0]!) ?? "1 vehicle";
  return `${ids.length} vehicles`;
}

/**
 * A single-choice vehicle filter — "All vehicles" or one of them — as the
 * options, summary and active flag an AppToolbarFilter + VehicleFilterList need.
 * `selected` is the page's own ref; empty or undefined means every vehicle.
 */
export function useVehicleFilter(selected: Ref<string | undefined>) {
  const { data: vehicles } = useVehicles();

  const select = (id: string | undefined) => (selected.value = id);

  const options = computed<FilterOption[]>(() => [
    {
      id: "all",
      label: "All vehicles",
      get isActive() {
        return !selected.value;
      },
      onSelect: () => select(undefined),
    },
    ...(vehicles.value ?? []).map((vehicle) => ({
      id: vehicle.id,
      label: vehicle.name,
      get isActive() {
        return selected.value === vehicle.id;
      },
      onSelect: () => select(vehicle.id),
    })),
  ]);

  const summary = computed(() =>
    vehicleFilterSummary(
      selected.value ? [selected.value] : [],
      (id) => vehicles.value?.find((v) => v.id === id)?.name,
    ),
  );

  const isNarrowed = computed(() => !!selected.value);

  return { options, summary, isNarrowed };
}
