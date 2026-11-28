import { computed, toValue, type MaybeRefOrGetter } from "vue";
import { isSameYear, isToday } from "date-fns";
import type { SegmentedItem } from "@/components/app/AppSegmented.vue";
import { formatDate } from "@/lib/utils/date.ts";

/**
 * The presets, labels and summary for a date-range filter, over any
 * `{ startDate, endDate }` the page owns. Timeline uses it today; Statistics is
 * the obvious next caller.
 *
 * There is no "custom" mode to switch into: a range is custom simply because no
 * preset describes it, which is what lets the panel keep presets and calendar on
 * screen together. Both bounds are whole days — the panel picks dates, not
 * instants — so callers compare with startOfDay/endOfDay.
 */
export type DateRangeValue = { startDate?: Date; endDate?: Date };

export type DatePresetId = "30d" | "year" | "all";

function startOfDaysAgo(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

/**
 * `label` is for the segmented control, where the surrounding control supplies
 * the context; `summary` is for the button and the preset list, where it has to
 * stand on its own.
 */
export const DATE_PRESETS: { id: DatePresetId; label: string; summary: string; start: () => Date | null }[] = [
  { id: "30d", label: "30 days", summary: "Last 30 days", start: () => startOfDaysAgo(30) },
  {
    id: "year",
    label: "This year",
    summary: "This year",
    start: () => new Date(new Date().getFullYear(), 0, 1),
  },
  { id: "all", label: "All time", summary: "All time", start: () => null },
];

export const DATE_PRESET_ITEMS: SegmentedItem<DatePresetId>[] = DATE_PRESETS.map(({ id, label }) => ({
  value: id,
  label,
}));

/** "29 Oct", or "29 Oct 2025" once it leaves the current year. */
const shortDay = (d: Date | string) =>
  formatDate(d, {
    dateStyle: undefined,
    day: "numeric",
    month: "short",
    year: isSameYear(new Date(d), new Date()) ? undefined : "numeric",
  });

export function useDateRangeFilter(range: MaybeRefOrGetter<DateRangeValue>, onChange: (next: DateRangeValue) => void) {
  const value = computed(() => toValue(range));

  const matchedPreset = computed(() => {
    const { startDate, endDate } = value.value;
    if (endDate) return undefined;
    if (!startDate) return DATE_PRESETS.find((p) => p.id === "all");

    const start = new Date(startDate).getTime();
    return DATE_PRESETS.find((p) => p.start()?.getTime() === start);
  });

  /** `undefined` while the range is one no preset describes. */
  const activePreset = computed<DatePresetId | undefined>({
    get: () => matchedPreset.value?.id,
    set(id) {
      const preset = DATE_PRESETS.find((p) => p.id === id);
      onChange({ startDate: preset?.start() ?? undefined, endDate: undefined });
    },
  });

  /**
   * Sets a hand-picked range. An end of today is dropped rather than stored —
   * "until now" is what an open end already means, and it lets a calendar pick
   * that happens to equal a preset light that preset up.
   */
  const setRange = (start: Date | undefined, end: Date | undefined) =>
    onChange({ startDate: start, endDate: end && !isToday(end) ? end : undefined });

  /** A range is "set" only when it narrows anything — "All time" does not. */
  const isNarrowed = computed(() => !!value.value.startDate || !!value.value.endDate);

  /** The button label: it names the range, not the dimension. */
  const summary = computed(() => {
    if (!isNarrowed.value) return "All time";
    if (matchedPreset.value) return matchedPreset.value.summary;

    const { startDate, endDate } = value.value;
    if (!startDate) return `Until ${shortDay(endDate!)}`;
    if (!endDate) return `Since ${shortDay(startDate)}`;
    return `${shortDay(startDate)} – ${shortDay(endDate)}`;
  });

  /** The same range spelled out, for the panel that edits it. */
  const detail = computed(() => {
    const { startDate, endDate } = value.value;
    if (!startDate && !endDate) return "All time";
    return [startDate ? formatDate(startDate) : "…", endDate ? formatDate(endDate) : "Today"].join(" — ");
  });

  return { activePreset, setRange, summary, detail, isNarrowed };
}
