import { computed } from "vue";
import type { SegmentedItem } from "@/components/app/AppSegmented.vue";
import { formatDate } from "@/lib/utils/date.ts";
import { useTimelineFilters } from "./useTimelineFilters.ts";

/**
 * The date-range half of the timeline filters, shared by the desktop bar's date
 * popover and the mobile drawer.
 *
 * It lived inside TimelineFilterDrawer while the drawer was the only place a
 * date range could be set — the desktop rail never carried one, which was the
 * filtering story's real gap rather than a cosmetic one.
 */

type RangeId = "30d" | "year" | "all" | "custom";

function startOfDaysAgo(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

/**
 * `label` is what the segmented control shows, where the surrounding control
 * supplies the context; `summary` is what the bar's button shows, where it has
 * to stand on its own.
 */
const PRESETS: {
  id: Exclude<RangeId, "custom">;
  label: string;
  summary: string;
  start: () => Date | null;
}[] = [
  { id: "30d", label: "30 days", summary: "Last 30 days", start: () => startOfDaysAgo(30) },
  {
    id: "year",
    label: "This year",
    summary: "This year",
    start: () => new Date(new Date().getFullYear(), 0, 1),
  },
  { id: "all", label: "All time", summary: "All time", start: () => null },
];

const RANGE_ITEMS: SegmentedItem<RangeId>[] = [
  ...PRESETS.map(({ id, label }) => ({ value: id, label })),
  { value: "custom", label: "Custom" },
];

export function useTimelineDateRange() {
  const { filters, patch, customRangeSticky } = useTimelineFilters();

  const matchedPreset = computed(() => {
    const { startDate, endDate } = filters.value;
    if (endDate) return undefined;
    if (!startDate) return PRESETS.find((p) => p.id === "all");

    const start = new Date(startDate).getTime();
    return PRESETS.find((p) => p.start()?.getTime() === start);
  });

  /** Custom is whatever the presets cannot describe — including any end date. */
  const activeRange = computed<RangeId>({
    get() {
      if (customRangeSticky.value) return "custom";
      return matchedPreset.value?.id ?? "custom";
    },
    set(id) {
      customRangeSticky.value = id === "custom";
      if (id === "custom") return;

      const preset = PRESETS.find((p) => p.id === id);
      patch({ startDate: preset?.start() ?? null, endDate: null });
    },
  });

  /** A range is "set" only when it narrows anything — "All time" does not. */
  const isNarrowed = computed(() => !!filters.value.startDate || !!filters.value.endDate);

  /**
   * The button label. It names the range rather than the dimension: a control
   * that says "Date" makes you open it to find out what it is doing.
   */
  const summary = computed(() => {
    if (!isNarrowed.value) return "All time";
    if (matchedPreset.value) return matchedPreset.value.summary;

    const { startDate, endDate } = filters.value;
    return [startDate, endDate]
      .map((d) => (d ? formatDate(d, { dateStyle: "short" }) : "…"))
      .join(" – ");
  });

  /** The same range spelled out, for the panel that edits it. */
  const detail = computed(() => {
    const { startDate, endDate } = filters.value;
    if (!startDate && !endDate) return "All time";
    return [startDate, endDate].map((d) => (d ? formatDate(d) : "…")).join(" — ");
  });

  return { activeRange, summary, detail, isNarrowed, RANGE_ITEMS };
}
