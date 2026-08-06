import type { TimelineQueryInput } from "@repo/validation";
import { TimelineEventTypes, type TimelineEventType } from "@repo/validation";
import { computed, ref } from "vue";
import { getClientTimeZone } from "@/lib/utils/date.ts";
import { useSearch } from "@/lib/composables/useSearch.ts";
import { useTimelineFacets } from "@/lib/queries/timeline/timeline-query.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";

export type TimelineFilters = Omit<TimelineQueryInput, "timeZone">;
const empty = (): TimelineFilters => ({
  vehicleIds: [],
  eventTypes: [],
  startDate: null,
  endDate: null,
  search: undefined,
});

/**
 * A filter option as the rail renders it. `isActive` and `count` are getters so
 * the template reads them as plain values and Vue still tracks them per render.
 */
export type FilterOption = {
  id: string;
  label: string;
  readonly isActive: boolean;
  readonly count?: number | undefined;
  onSelect: () => void;
};

/**
 * An empty list is the canonical "everything", so selecting every option folds
 * back to it — that is what keeps "All" lit instead of leaving an equivalent
 * but unrecognised full selection behind.
 */
const collapseWhenAll = <T>(next: T[], total: number | undefined) =>
  total && next.length >= total ? [] : next;

// Module scoped so Rail and drawer see the same filter ref
const filters = ref<TimelineFilters>(empty());

export function useTimelineFilters() {
  // Query input format for requesting facets and timeline items
  const queryInput = computed<TimelineQueryInput>(() => ({
    ...filters.value,
    timeZone: getClientTimeZone(),
  }));

  const { data: facets } = useTimelineFacets(queryInput);

  const patch = (p: Partial<TimelineFilters>) => {
    filters.value = { ...filters.value, ...p };
  };

  // EVENT TYPES
  const toggleEventType = (type: TimelineEventType) => {
    const current = filters.value.eventTypes ?? [];
    const next = current.includes(type) ? current.filter((t) => t !== type) : [...current, type];
    patch({ eventTypes: collapseWhenAll(next, TimelineEventTypes.length) });
  };

  const setAllTypes = () => patch({ eventTypes: [] });
  const allTypesActive = computed(() => (filters.value.eventTypes?.length ?? 0) == 0);
  const isTypeActive = (type: TimelineEventType) => (filters.value.eventTypes ?? []).includes(type);

  const reset = () => {
    filters.value = empty();
    searchInput.value = "";
  };

  const activeFilterCount = computed(() => {
    const f = filters.value;
    return (
      (f.vehicleIds?.length ? 1 : 0) +
      (f.eventTypes?.length ?? 0) +
      (f.startDate ? 1 : 0) +
      (f.endDate ? 1 : 0) +
      (f.search?.trim() ? 1 : 0)
    );
  });

  const eventTypes = computed<FilterOption[]>(() => [
    {
      id: "all",
      label: "All",
      get isActive() {
        return allTypesActive.value;
      },
      get count() {
        return facets.value?.total;
      },
      onSelect: () => setAllTypes(),
    },
    ...TimelineEventTypes.map((type) => ({
      id: type,
      label: TYPE_LABELS[type],
      get isActive() {
        return isTypeActive(type);
      },
      get count() {
        return facets.value?.byType[type];
      },
      onSelect: () => toggleEventType(type),
    })),
  ]);

  // SEARCH
  const { searchInput } = useSearch(filters);

  // VEHICLE FILTERS
  const { data: vehicles } = useVehicles();
  const isVehicleActive = (id: string) => (filters.value.vehicleIds ?? []).includes(id);
  const setAllVehicles = () => patch({ vehicleIds: [] });
  const allVehiclesActive = computed(() => (filters.value.vehicleIds?.length ?? 0) == 0);

  const toggleVehicle = (id: string) => {
    const current = filters.value.vehicleIds ?? [];
    const next = current.includes(id) ? current.filter((v) => v !== id) : [...current, id];
    patch({ vehicleIds: collapseWhenAll(next, vehicles.value?.length) });
  };

  const vehicleOptions = computed<FilterOption[]>(() => [
    {
      id: "all",
      label: "All Vehicles",
      get isActive() {
        return allVehiclesActive.value;
      },
      onSelect: () => setAllVehicles(),
    },
    ...(vehicles.value ?? []).map((vehicle) => ({
      id: vehicle.id,
      label: vehicle.name,
      get isActive() {
        return isVehicleActive(vehicle.id);
      },
      get count() {
        return facets.value?.byVehicle[vehicle.id];
      },
      onSelect: () => toggleVehicle(vehicle.id),
    })),
  ]);

  return {
    filters,
    searchInput,
    queryInput,
    allTypesActive,
    activeFilterCount,
    eventTypes,

    vehicleOptions,
    totalEventCount: computed(() => facets.value?.total),

    patch,
    toggleEventType,
    setAllTypes,
    isTypeActive,
    reset,
  };
}

const TYPE_LABELS: Record<TimelineEventType, string> = {
  refill: "Refill",
  maintenance: "Maintenance",
  todo: "Todo",
};
