import { computed } from "vue";
import { isSameYear, isToday } from "date-fns";
import type { SegmentedItem } from "@/components/app/AppSegmented.vue";
import { formatDate } from "@/lib/utils/date.ts";
import { useTimelineFilters } from "./useTimelineFilters.ts";

/**
 * The date-range half of the timeline filters, shared by the desktop bar's date
 * popover and the mobile drawer.
 *
 * There is no "custom" mode to switch into: a range is custom simply because no
 * preset describes it, which is what lets the panel keep presets and calendar
 * on screen together instead of swapping one for the other.
 */

type PresetId = "30d" | "year" | "all";

function startOfDaysAgo(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

/**
 * `label` is what the segmented control shows, where the surrounding control
 * supplies the context; `summary` is what the bar's button and the popover's
 * preset list show, where it has to stand on its own.
 */
const PRESETS: { id: PresetId; label: string; summary: string; start: () => Date | null }[] = [
  { id: "30d", label: "30 days", summary: "Last 30 days", start: () => startOfDaysAgo(30) },
  {
    id: "year",
    label: "This year",
    summary: "This year",
    start: () => new Date(new Date().getFullYear(), 0, 1),
  },
  { id: "all", label: "All time", summary: "All time", start: () => null },
];

const PRESET_ITEMS: SegmentedItem<PresetId>[] = PRESETS.map(({ id, label }) => ({ value: id, label }));

/** "29 Oct", or "29 Oct 2025" once it leaves the current year. */
const shortDay = (d: Date | string) =>
  formatDate(d, {
    dateStyle: undefined,
    day: "numeric",
    month: "short",
    year: isSameYear(new Date(d), new Date()) ? undefined : "numeric",
  });

export function useTimelineDateRange() {
  const { filters, patch } = useTimelineFilters();

  const matchedPreset = computed(() => {
    const { startDate, endDate } = filters.value;
    if (endDate) return undefined;
    if (!startDate) return PRESETS.find((p) => p.id === "all");

    const start = new Date(startDate).getTime();
    return PRESETS.find((p) => p.start()?.getTime() === start);
  });

  /** `undefined` while the range is one no preset describes. */
  const activePreset = computed<PresetId | undefined>({
    get: () => matchedPreset.value?.id,
    set(id) {
      const preset = PRESETS.find((p) => p.id === id);
      patch({ startDate: preset?.start() ?? undefined, endDate: undefined });
    },
  });

  /**
   * Sets a hand-picked range. An end of today is dropped rather than stored —
   * "until now" is what an open end already means, and it lets a calendar pick
   * that happens to equal a preset light that preset up.
   */
  const setRange = (start: Date | undefined, end: Date | undefined) =>
    patch({ startDate: start, endDate: end && !isToday(end) ? end : undefined });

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
    if (!startDate) return `Until ${shortDay(endDate!)}`;
    if (!endDate) return `Since ${shortDay(startDate)}`;
    return `${shortDay(startDate)} – ${shortDay(endDate)}`;
  });

  /** The same range spelled out, for the panel that edits it. */
  const detail = computed(() => {
    const { startDate, endDate } = filters.value;
    if (!startDate && !endDate) return "All time";
    return [startDate ? formatDate(startDate) : "…", endDate ? formatDate(endDate) : "Today"].join(" — ");
  });

  return { activePreset, setRange, summary, detail, isNarrowed, PRESETS, PRESET_ITEMS };
}
