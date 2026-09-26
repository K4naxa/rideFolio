import { TimelineEventTypes, type TimelineEventType } from "@repo/validation";
import { computed, ref } from "vue";
import { useSearch } from "@/lib/composables/useSearch";
import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import { buildTimelineFacets, filterTimelineItems } from "./timelineFiltering";

// Used to filter timeline items from the timeline query.
// The filtering is done on device rather than on server to reduce the number of queries and to allow for a more responsive UI.
// The timeline query fetches all items and the filters are applied on the client side.
export type TimelineFilters = {
  vehicleIds: string[];
  eventTypes: TimelineEventType[];
  startDate: Date | undefined;
  endDate: Date | undefined;
  search?: string;
};

const empty = (): TimelineFilters => ({
  vehicleIds: [],
  eventTypes: [],
  startDate: undefined,
  endDate: undefined,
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
const collapseWhenAll = <T>(next: T[], total: number | undefined) => (total && next.length >= total ? [] : next);

// Module scoped so Rail and drawer see the same filter ref
const filters = ref<TimelineFilters>(empty());

/**
 * The search box shares that scope for the same reason. It is typed into in the
 * page header but cleared by a Reset that lives in the rail and the drawer — a
 * per-caller ref would leave those two looking at different boxes, so resetting
 * would drop the filter and leave the stale text sitting in the header.
 */
const { searchInput } = useSearch(filters);

/**
 * "Custom" is whatever the date presets cannot describe. It is sticky once
 * chosen, so the date inputs do not vanish under you the moment a hand-picked
 * start happens to land on midnight of a preset boundary.
 *
 * Module scoped for the same reason `searchInput` is: the bar and the drawer
 * are two faces of one filter, and Reset lives in both of them.
 */
const customRangeSticky = ref(false);

export function useTimelineFilters() {
  const { data: timelineItems } = useTimeline();
  const { data: vehicles } = useVehicles();

  /**
   * The option counts, read off the one list the client already holds.
   *
   * They used to be a `/timeline/facets` request keyed on the filters, which
   * made every pill press cost a round trip alongside the one refetching the
   * page itself. Counting an array the app has in memory is what lets the rail
   * respond on the same frame as the tap on a slow connection.
   *
   * `undefined` until the list lands, which is the difference between "no count
   * yet" — the rail renders an em dash — and a confident zero.
   */
  const facets = computed(() =>
    timelineItems.value
      ? buildTimelineFacets(
          timelineItems.value,
          filters.value,
          (vehicles.value ?? []).map((vehicle) => vehicle.id),
        )
      : undefined,
  );

  /** What the ledger renders: every dimension applied, newest first. */
  const filteredItems = computed(() => filterTimelineItems(timelineItems.value ?? [], filters.value));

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
    customRangeSticky.value = false;
  };

  // Every selection is one filter, whichever dimension it came from — three
  // vehicles read as "3" exactly like three types do.
  const activeFilterCount = computed(() => {
    const f = filters.value;
    return (
      (f.vehicleIds?.length ?? 0) +
      (f.eventTypes?.length ?? 0) +
      (f.startDate ? 1 : 0) +
      (f.endDate ? 1 : 0) +
      (f.search?.trim() ? 1 : 0)
    );
  });

  /**
   * What "Show N entries" promises — and, unlike a facet, every dimension
   * applied, so it is simply the length of what is about to be rendered.
   * Undefined until the list lands, so the label can say so.
   */
  const matchingCount = computed(() => (timelineItems.value ? filteredItems.value.length : undefined));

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

  // VEHICLE FILTERS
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
    customRangeSticky,
    allTypesActive,
    activeFilterCount,
    eventTypes,

    vehicleOptions,
    filteredItems,
    matchingCount,

    patch,
    toggleEventType,
    setAllTypes,
    isTypeActive,
    reset,
  };
}

const TYPE_LABELS: Record<TimelineEventType, string> = {
  refill: "Refill",
  serviceRecord: "Service",
  todo: "Todo",
};
