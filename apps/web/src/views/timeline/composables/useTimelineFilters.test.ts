import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick, type Ref } from "vue";
import type { TimelineItem, Vehicle } from "@repo/validation";
import { useTimelineFilters } from "./useTimelineFilters.ts";

/**
 * The composable's two data sources are queries, so they are replaced with bare
 * refs the tests write through. The mock factories own the refs — a `vi.hoisted`
 * block runs before Vue is importable, and a plain object would not be reactive
 * enough for the computeds under test.
 */
vi.mock("@/lib/queries/timeline/timeline-query", async () => {
  const { ref } = await import("vue");
  const data = ref<TimelineItem[] | undefined>(undefined);
  return { useTimeline: () => ({ data }), _items: data };
});

vi.mock("@/lib/queries/vehicles/vehicle-queries", async () => {
  const { ref } = await import("vue");
  const data = ref<Vehicle[]>([]);
  return { useVehicles: () => ({ data }), _vehicles: data };
});

const { _items: items } = (await import("@/lib/queries/timeline/timeline-query")) as unknown as {
  _items: Ref<TimelineItem[] | undefined>;
};
const { _vehicles: vehicles } = (await import("@/lib/queries/vehicles/vehicle-queries")) as unknown as {
  _vehicles: Ref<Vehicle[]>;
};

// Only `id` and `name` are ever read, so the rest of the shape is not built.
const vehicle = (id: string, name: string) => ({ id, name }) as unknown as Vehicle;

const VOLVO = vehicle("volvo", "Volvo V60");
const BMW = vehicle("bmw", "BMW E30");

/**
 * Timestamps are strings here on purpose: nothing revives dates on the way in
 * from the API, so that is what the filters really receive. They sit at midday
 * UTC so a date bound lands on the same calendar day in any runner's zone.
 *
 * Only the fields the filters read are built — a timeline item is a projection,
 * and these are the parts of it this module has an opinion about.
 */
const at = (day: string) => `${day}T12:00:00.000Z` as unknown as Date;

const refill = (id: string, vehicleId: string, day: string, notes: string | null = null) =>
  ({
    type: "refill",
    id,
    vehicleId,
    timestamp: at(day),
    notes,
  }) as TimelineItem;

const service = (id: string, vehicleId: string, day: string, title: string, serviceProvider: string | null = null) =>
  ({
    type: "serviceRecord",
    id,
    vehicleId,
    timestamp: at(day),
    title,
    serviceProvider,
    notes: null,
  }) as TimelineItem;

const todo = (id: string, vehicleId: string, day: string, title: string, description = "") =>
  ({
    type: "todo",
    id,
    vehicleId,
    timestamp: at(day),
    title,
    description,
  }) as TimelineItem;

/**
 * Newest first, the order the API returns. Three types over two vehicles, with
 * "brake" spread across one of each type so a search cuts every dimension.
 */
const TIMELINE: TimelineItem[] = [
  refill("jul-refill", "volvo", "2026-07-20", "Shell, full tank"),
  service("jul-service", "volvo", "2026-07-01", "Brake pads", "City Garage"),
  refill("jun-refill", "volvo", "2026-06-10"),
  refill("may-refill", "bmw", "2026-05-01", "Brake fluid top up"),
  service("mar-service", "bmw", "2026-03-15", "Oil change"),
  todo("feb-todo", "bmw", "2026-02-02", "Wash", "brake dust everywhere"),
];

/** Local midnight, the way a date picker hands one over. */
const pick = (year: number, month: number, day: number) => new Date(year, month - 1, day);

const optionIds = (options: { id: string }[]) => options.map((o) => o.id);
const activeIds = (options: { id: string; isActive: boolean }[]) => options.filter((o) => o.isActive).map((o) => o.id);
const counts = (options: { count?: number | undefined }[]) => options.map((o) => o.count);
const itemIds = (list: TimelineItem[]) => list.map((item) => item.id);

// `filters` and `searchInput` live at module scope so the rail and the drawer
// share one state — which also means they survive between tests unless they are
// put back by hand. Timers are faked for every test, not just the debounce ones,
// so a pending search debounce can never land inside a later test.
beforeEach(() => {
  vi.useFakeTimers();
  useTimelineFilters().reset();
  items.value = TIMELINE;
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
      startDate: undefined,
      endDate: undefined,
      search: undefined,
    });
    expect(activeFilterCount.value).toBe(0);
    expect(allTypesActive.value).toBe(true);
  });

  test("shows the whole timeline until something narrows it", () => {
    const { filteredItems } = useTimelineFilters();

    expect(filteredItems.value).toHaveLength(TIMELINE.length);
  });
});

describe("event types", () => {
  test("offers All plus every known type", () => {
    const { eventTypes } = useTimelineFilters();

    expect(optionIds(eventTypes.value)).toEqual(["all", "refill", "serviceRecord", "todo"]);
  });

  test("All is the zero-selection state, not a fourth type", () => {
    const { eventTypes, toggleEventType } = useTimelineFilters();
    expect(activeIds(eventTypes.value)).toEqual(["all"]);

    toggleEventType("refill");

    expect(activeIds(eventTypes.value)).toEqual(["refill"]);
  });

  test("toggling the same type twice puts it back", () => {
    const { filters, toggleEventType, isTypeActive } = useTimelineFilters();

    toggleEventType("serviceRecord");
    toggleEventType("serviceRecord");

    expect(isTypeActive("serviceRecord")).toBe(false);
    expect(filters.value.eventTypes).toEqual([]);
  });

  test("selecting every type collapses back to the empty 'all'", () => {
    const { filters, toggleEventType, allTypesActive } = useTimelineFilters();

    toggleEventType("refill");
    toggleEventType("serviceRecord");
    toggleEventType("todo");

    // Not ["refill","serviceRecord","todo"] — an equivalent-but-unrecognised full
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

  test("narrows the list to the selected types", () => {
    const { filteredItems, toggleEventType } = useTimelineFilters();

    toggleEventType("refill");
    expect(filteredItems.value.map((i) => i.type)).toEqual(["refill", "refill", "refill"]);

    toggleEventType("todo");
    expect(filteredItems.value).toHaveLength(4);
  });

  test("counts are read off the list, with All carrying the total", () => {
    const { eventTypes } = useTimelineFilters();

    expect(counts(eventTypes.value)).toEqual([6, 3, 2, 1]);
  });

  test("counts stay put while types are ticked — the dimension ignores itself", () => {
    const { eventTypes, toggleEventType } = useTimelineFilters();

    toggleEventType("refill");

    // Otherwise every unticked pill would read 0 the moment one is ticked, and
    // the counts would stop answering "what would I get if I picked this?".
    expect(counts(eventTypes.value)).toEqual([6, 3, 2, 1]);
  });

  test("counts follow the other dimensions", () => {
    const { eventTypes, patch } = useTimelineFilters();

    patch({ vehicleIds: ["volvo"] });

    expect(counts(eventTypes.value)).toEqual([3, 2, 1, 0]);
  });

  test("counts are absent until the timeline lands, rather than zero", () => {
    items.value = undefined;
    const { eventTypes } = useTimelineFilters();
    expect(counts(eventTypes.value)).toEqual([undefined, undefined, undefined, undefined]);

    items.value = TIMELINE;

    expect(counts(eventTypes.value)).toEqual([6, 3, 2, 1]);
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

  test("narrows the list to the selected vehicles", () => {
    const { filteredItems, vehicleOptions } = useTimelineFilters();

    vehicleOptions.value.find((o) => o.id === "bmw")!.onSelect();

    expect(filteredItems.value.every((item) => item.vehicleId === "bmw")).toBe(true);
    expect(filteredItems.value).toHaveLength(3);
  });

  test("counts are read off the list; All Vehicles has none of its own", () => {
    const { vehicleOptions } = useTimelineFilters();

    expect(counts(vehicleOptions.value)).toEqual([undefined, 3, 3]);
  });

  test("counts stay put while vehicles are ticked, but follow the types", () => {
    const { vehicleOptions, patch } = useTimelineFilters();

    patch({ vehicleIds: ["volvo"] });
    expect(counts(vehicleOptions.value)).toEqual([undefined, 3, 3]);

    patch({ eventTypes: ["refill"] });
    expect(counts(vehicleOptions.value)).toEqual([undefined, 2, 1]);
  });

  test("a vehicle with nothing in range reads zero, not absent", () => {
    vehicles.value = [VOLVO, BMW, vehicle("yamaha", "Yamaha XSR")];
    const { vehicleOptions } = useTimelineFilters();

    expect(vehicleOptions.value.find((o) => o.id === "yamaha")!.count).toBe(0);
  });

  test("counts are absent until the timeline lands", () => {
    items.value = undefined;
    const { vehicleOptions } = useTimelineFilters();

    expect(counts(vehicleOptions.value)).toEqual([undefined, undefined, undefined]);
  });
});

describe("dates", () => {
  test("keeps everything from the start date on", () => {
    const { filteredItems, patch } = useTimelineFilters();

    patch({ startDate: pick(2026, 6, 1) });

    expect(itemIds(filteredItems.value)).toEqual(["jul-refill", "jul-service", "jun-refill"]);
  });

  test("the end bound keeps the whole day it names", () => {
    const { filteredItems, patch } = useTimelineFilters();

    // Midnight is what a date picker hands over; the service booked later that
    // same day is still inside "up to 15 March".
    patch({ endDate: pick(2026, 3, 15) });

    expect(itemIds(filteredItems.value)).toEqual(["mar-service", "feb-todo"]);
  });
});

describe("search", () => {
  test("matches notes, titles and providers, case-insensitively", () => {
    const { filteredItems, patch } = useTimelineFilters();

    patch({ search: "BRAKE" });

    expect(itemIds(filteredItems.value)).toEqual(["jul-service", "may-refill", "feb-todo"]);
  });

  test("narrows both facet dimensions", () => {
    const { eventTypes, vehicleOptions, patch } = useTimelineFilters();

    patch({ search: "brake" });

    expect(counts(eventTypes.value)).toEqual([3, 1, 1, 1]);
    expect(counts(vehicleOptions.value)).toEqual([undefined, 1, 2]);
  });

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
    toggleEventType("serviceRecord");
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
  test("is the whole list while nothing is selected", () => {
    const { matchingCount } = useTimelineFilters();

    expect(matchingCount.value).toBe(6);
  });

  test("is what the list will show, every dimension applied", () => {
    const { matchingCount, toggleEventType, patch } = useTimelineFilters();

    toggleEventType("refill");
    expect(matchingCount.value).toBe(3);

    // Unlike a facet, this one narrows across dimensions: bmw has one refill.
    patch({ vehicleIds: ["bmw"] });
    expect(matchingCount.value).toBe(1);
  });

  test("sums the selected types", () => {
    const { matchingCount, toggleEventType } = useTimelineFilters();

    toggleEventType("serviceRecord");
    toggleEventType("todo");

    expect(matchingCount.value).toBe(3);
  });

  test("is undefined until the timeline lands, so the label can say so", () => {
    items.value = undefined;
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
      startDate: undefined,
      endDate: undefined,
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

  test("two callers see one filtered list", () => {
    const view = useTimelineFilters();
    const drawer = useTimelineFilters();

    drawer.toggleEventType("todo");

    expect(itemIds(view.filteredItems.value)).toEqual(["feb-todo"]);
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
