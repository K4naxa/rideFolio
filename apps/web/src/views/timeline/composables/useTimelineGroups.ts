import { computed, type ComputedRef, type MaybeRefOrGetter, toValue } from "vue";
import type { TimelineItem } from "@repo/validation";
import { formatMonthYear, getClientTimeZone } from "@/lib/utils/date.ts";

import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";

export type TimelineGroup = {
  /** Stable `YYYY-MM` key, bucketed in `timeZone`. */
  key: string;
  /** "July 2026". */
  label: string;
  items: TimelineItem[];
  /** Summed cost, or null when no item in the group carries one. */
  cost: number | null;
};

function costOf(item: TimelineItem): number | null {
  switch (item.type) {
    case "refill":
    case "maintenance":
      return item.data.costTotal;
    case "todo":
      return null;
  }
}

/**
 * Buckets a flat, newest-first timeline into month headings.
 *
 * `timeZone` MUST be the same value sent as the `tz` param on the timeline
 * request — the server aligns its page windows to month boundaries in that
 * zone, so grouping in any other zone would split a page across headings.
 *
 * Because those windows are month-aligned on both ends, every loaded month is
 * complete; there is no partial trailing group. See docs/adr/0001.
 */
export function useTimelineGroups(
  items: MaybeRefOrGetter<TimelineItem[]>,
  timeZone?: MaybeRefOrGetter<string>,
): ComputedRef<TimelineGroup[]> {
  return computed(() => {
    const tz = toValue(timeZone) ?? getClientTimeZone();

    const groups: Map<string, TimelineGroup> = new Map();

    for (const item of toValue(items)) {
      const key = format(new TZDate(item.timestamp, tz), "yyyy-MM");

      if (!groups.has(key)) {
        const newGroup: TimelineGroup = {
          key,
          label: formatMonthYear(item.timestamp, tz),
          items: [],
          cost: null,
        };
        groups.set(key, newGroup);
      }

      const current = groups.get(key)!;
      current.items.push(item);
      const cost = costOf(item);
      if (cost != null) current.cost = (current.cost ?? 0) + cost;
    }

    return Array.from(groups.values());
  });
}
