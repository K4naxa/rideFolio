import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick, type Ref } from "vue";
import type { TimelineFacets, Vehicle } from "@repo/validation";
import { useTimelineFilters } from "./useTimelineFilters.ts";

/**
 * The composable's two data sources are queries, so they are replaced with bare
 * refs the tests write through. The mock factories own the refs — a `vi.hoisted`
 * block runs before Vue is importable, and a plain object would not be reactive
 * enough for the computeds under test.
 */
vi.mock("@/lib/queries/timeline/timeline-query.ts", async () => {
  const { ref } = await import("vue");
  const data = ref<TimelineFacets | undefined>(undefined);
  return { useTimelineFacets: () => ({ data }), _facets: data };
});

vi.mock("@/lib/queries/vehicles/vehicle-queries.ts", async () => {
  const { ref } = await import("vue");
  const data = ref<Vehicle[]>([]);
  return { useVehicles: () => ({ data }), _vehicles: data };
});

const { _facets: facets } =
  (await import("@/lib/queries/timeline/timeline-query.ts")) as unknown as {
    _facets: Ref<TimelineFacets | undefined>;
  };
const { _vehicles: vehicles } =
  (await import("@/lib/queries/vehicles/vehicle-queries.ts")) as unknown as {
    _vehicles: Ref<Vehicle[]>;
  };

// Only `id` and `name` are ever read, so the rest of the shape is not built.
const vehicle = (id: string, name: string) => ({ id, name }) as unknown as Vehicle;

const VOLVO = vehicle("volvo", "Volvo V60");
const BMW = vehicle("bmw", "BMW E30");

const buildFacets = (overrides: Partial<TimelineFacets> = {}): TimelineFacets => ({
  total: 219,
  byType: { refill: 128, maintenance: 24, todo: 32 },
  byVehicle: { volvo: 140, bmw: 79 },
  ...overrides,
});

const optionIds = (options: { id: string }[]) => options.map((o) => o.id);
const activeIds = (options: { id: string; isActive: boolean }[]) =>
  options.filter((o) => o.isActive).map((o) => o.id);

// `filters` and `searchInput` live at module scope so the rail and the drawer
// share one state — which also means they survive between tests unless they are
// put back by hand. Timers are faked for every test, not just the debounce ones,
// so a pending search debounce can never land inside a later test.
beforeEach(() => {
  vi.useFakeTimers();
  useTimelineFilters().reset();
  facets.value = buildFacets();
  vehicles.value = [VOLVO, BMW];
});

afterEach(() => {
  vi.useRealTimers();
});

describe("defaults", () => {
  test("starts with nothing selected", () => {
    const { filters, activeFilterCount, allTypesActive } = useTimelineFilters();

    expect(filters.value).toEqual({
      vehicleIds: [],
      eventTypes: [],
      startDate: null,
      endDate: null,
      search: undefined,
    });
    expect(activeFilterCount.value).toBe(0);
    expect(allTypesActive.value).toBe(true);
  });

  test("queryInput carries the filters plus the client time zone", () => {
    const { queryInput, patch } = useTimelineFilters();
    patch({ eventTypes: ["refill"] });

    expect(queryInput.value.eventTypes).toEqual(["refill"]);
    expect(queryInput.value.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });
});

describe("event types", () => {
  test("offers All plus every known type", () => {
    const { eventTypes } = useTimelineFilters();

    expect(optionIds(eventTypes.value)).toEqual(["all", "refill", "maintenance", "todo"]);
  });

  test("All is the zero-selection state, not a fourth type", () => {
    const { eventTypes, toggleEventType } = useTimelineFilters();
    expect(activeIds(eventTypes.value)).toEqual(["all"]);

    toggleEventType("refill");

    expect(activeIds(eventTypes.value)).toEqual(["refill"]);
  });

  test("toggling the same type twice puts it back", () => {
    const { filters, toggleEventType, isTypeActive } = useTimelineFilters();

    toggleEventType("maintenance");
    toggleEventType("maintenance");

    expect(isTypeActive("maintenance")).toBe(false);
    expect(filters.value.eventTypes).toEqual([]);
  });

  test("selecting every type collapses back to the empty 'all'", () => {
    const { filters, toggleEventType, allTypesActive } = useTimelineFilters();

    toggleEventType("refill");
    toggleEventType("maintenance");
    toggleEventType("todo");

    // Not ["refill","maintenance","todo"] — an equivalent-but-unrecognised full
    // selection would leave "All" unlit while showing everything.
    expect(filters.value.eventTypes).toEqual([]);
    expect(allTypesActive.value).toBe(true);
  });

  test("setAllTypes clears an existing selection", () => {
    const { filters, toggleEventType, setAllTypes } = useTimelineFilters();
    toggleEventType("todo");

    setAllTypes();

    expect(filters.value.eventTypes).toEqual([]);
  });

  test("counts come from the facets, with All carrying the total", () => {
    const { eventTypes } = useTimelineFilters();

    expect(eventTypes.value.map((o) => o.count)).toEqual([219, 128, 24, 32]);
  });

  test("counts follow the facets when they arrive", () => {
    facets.value = undefined;
    const { eventTypes } = useTimelineFilters();
    expect(eventTypes.value.map((o) => o.count)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);

    facets.value = buildFacets({ total: 7, byType: { refill: 3, maintenance: 2, todo: 2 } });

    expect(eventTypes.value.map((o) => o.count)).toEqual([7, 3, 2, 2]);
  });
});

describe("vehicles", () => {
  test("offers All Vehicles plus every accessible vehicle", () => {
    const { vehicleOptions } = useTimelineFilters();

    expect(optionIds(vehicleOptions.value)).toEqual(["all", "volvo", "bmw"]);
    expect(activeIds(vehicleOptions.value)).toEqual(["all"]);
  });

  test("selecting one vehicle deactivates All Vehicles", () => {
    const { filters, vehicleOptions } = useTimelineFilters();

    vehicleOptions.value.find((o) => o.id === "volvo")!.onSelect();

    expect(filters.value.vehicleIds).toEqual(["volvo"]);
    expect(activeIds(vehicleOptions.value)).toEqual(["volvo"]);
  });

  test("selecting every vehicle collapses back to the empty 'all'", () => {
    const { filters, vehicleOptions } = useTimelineFilters();

    vehicleOptions.value.find((o) => o.id === "volvo")!.onSelect();
    vehicleOptions.value.find((o) => o.id === "bmw")!.onSelect();

    expect(filters.value.vehicleIds).toEqual([]);
    expect(activeIds(vehicleOptions.value)).toEqual(["all"]);
  });

  test("All Vehicles clears an existing selection", () => {
    const { filters, vehicleOptions } = useTimelineFilters();
    vehicleOptions.value.find((o) => o.id === "bmw")!.onSelect();

    vehicleOptions.value.find((o) => o.id === "all")!.onSelect();

    expect(filters.value.vehicleIds).toEqual([]);
  });

  test("counts come from the facets; All Vehicles has none of its own", () => {
    const { vehicleOptions } = useTimelineFilters();

    expect(vehicleOptions.value.map((o) => o.count)).toEqual([undefined, 140, 79]);
  });

  test("a vehicle missing from the facets reads as no count, not zero", () => {
    vehicles.value = [VOLVO, BMW, vehicle("yamaha", "Yamaha XSR")];
    const { vehicleOptions } = useTimelineFilters();

    expect(vehicleOptions.value.find((o) => o.id === "yamaha")!.count).toBeUndefined();
  });
});

describe("activeFilterCount", () => {
  test("counts each selected type separately", () => {
    const { activeFilterCount, toggleEventType } = useTimelineFilters();

    toggleEventType("refill");
    toggleEventType("todo");

    expect(activeFilterCount.value).toBe(2);
  });

  test("counts each selected vehicle separately, like the types", () => {
    const { activeFilterCount, patch } = useTimelineFilters();

    patch({ vehicleIds: ["volvo"] });
    expect(activeFilterCount.value).toBe(1);

    patch({ vehicleIds: ["volvo", "bmw"] });
    expect(activeFilterCount.value).toBe(2);
  });

  test("a collapsed 'all' selection counts as nothing on either dimension", () => {
    const { activeFilterCount, vehicleOptions, toggleEventType } = useTimelineFilters();

    vehicleOptions.value.find((o) => o.id === "volvo")!.onSelect();
    vehicleOptions.value.find((o) => o.id === "bmw")!.onSelect();
    toggleEventType("refill");
    toggleEventType("maintenance");
    toggleEventType("todo");

    expect(activeFilterCount.value).toBe(0);
  });

  test("counts each date bound and a non-blank search", () => {
    const { activeFilterCount, patch } = useTimelineFilters();

    patch({ startDate: new Date("2026-01-01"), endDate: new Date("2026-07-25") });
    expect(activeFilterCount.value).toBe(2);

    patch({ search: "brake" });
    expect(activeFilterCount.value).toBe(3);
  });

  test("a whitespace-only search is not a filter", () => {
    const { activeFilterCount, patch } = useTimelineFilters();

    patch({ search: "   " });

    expect(activeFilterCount.value).toBe(0);
  });
});

describe("matchingCount", () => {
  test("is the facet total while no type is selected", () => {
    const { matchingCount } = useTimelineFilters();

    expect(matchingCount.value).toBe(219);
  });

  test("is that type's count for a single selection", () => {
    const { matchingCount, toggleEventType } = useTimelineFilters();

    toggleEventType("maintenance");

    expect(matchingCount.value).toBe(24);
  });

  test("sums the selected types, because the total ignores them", () => {
    const { matchingCount, toggleEventType } = useTimelineFilters();

    toggleEventType("maintenance");
    toggleEventType("todo");

    expect(matchingCount.value).toBe(56);
  });

  test("is undefined until the facets land, so the label can say so", () => {
    facets.value = undefined;
    const { matchingCount } = useTimelineFilters();

    expect(matchingCount.value).toBeUndefined();
  });
});

describe("reset", () => {
  test("puts every dimension back", () => {
    const { filters, activeFilterCount, patch, reset } = useTimelineFilters();
    patch({
      vehicleIds: ["volvo"],
      eventTypes: ["refill"],
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-07-25"),
      search: "brake",
    });

    reset();

    expect(filters.value).toEqual({
      vehicleIds: [],
      eventTypes: [],
      startDate: null,
      endDate: null,
      search: undefined,
    });
    expect(activeFilterCount.value).toBe(0);
  });
});

describe("shared state", () => {
  test("two callers edit one set of filters", () => {
    const rail = useTimelineFilters();
    const drawer = useTimelineFilters();

    drawer.toggleEventType("refill");

    expect(rail.filters.value.eventTypes).toEqual(["refill"]);
    expect(rail.activeFilterCount.value).toBe(1);
  });

  test("two callers type into one search box", () => {
    const header = useTimelineFilters();
    const drawer = useTimelineFilters();

    header.searchInput.value = "brake";

    expect(drawer.searchInput.value).toBe("brake");
  });

  test("a reset anywhere empties the box the header is bound to", async () => {
    const header = useTimelineFilters();
    const drawer = useTimelineFilters();

    header.searchInput.value = "brake";
    await nextTick();
    vi.advanceTimersByTime(300);
    expect(header.filters.value.search).toBe("brake");

    // Reset lives in the rail and the drawer, never next to the box itself.
    drawer.reset();

    expect(header.searchInput.value).toBe("");
    expect(header.filters.value.search).toBeUndefined();
  });
});

describe("search", () => {
  test("reaches the filters once typing settles", async () => {
    const { filters, searchInput } = useTimelineFilters();

    searchInput.value = "brake";
    await nextTick();
    expect(filters.value.search).toBeUndefined();

    vi.advanceTimersByTime(300);
    expect(filters.value.search).toBe("brake");
  });

  test("a cleared box is not a filter", async () => {
    const { filters, searchInput } = useTimelineFilters();

    searchInput.value = "brake";
    await nextTick();
    vi.advanceTimersByTime(300);

    searchInput.value = "   ";
    await nextTick();
    vi.advanceTimersByTime(300);

    expect(filters.value.search).toBeUndefined();
  });
});
