import type { TimelineItem } from "@repo/validation";
import type { IconProps } from "@/components/icons/Icon.vue";
import type { LogIconType } from "@/components/icons/LogTypeIcon.vue";
import { formatDate } from "@/lib/utils/date.ts";

/**
 * What a timeline row says, independent of how the row lays it out.
 *
 * Details carry an icon instead of being joined with a separator: the glyph is
 * the separator, and it says what the number is ("141,101 km" beside a gauge
 * needs no "odometer" label). `srLabel` gives screen readers what the glyph
 * says, for the values that don't already say it themselves ("2 parts" does).
 */
export type TimelineDetail = { icon: IconProps["name"]; text: string; srLabel?: string };

export type TimelineEntryView = {
  /** Drives LogTypeIcon — the same tile the create menu and needs-attention use. */
  iconType: Extract<LogIconType, "refill" | "service" | "todo">;
  icon?: IconProps["name"];
  typeLabel: string;
  title: string;
  details: TimelineDetail[];
  /** The type's characteristic measure — consumption for refills. */
  metric: string | null;
  cost: string | null;
};

function distance(measure: { value: number | null; unit: string } | null | undefined) {
  if (!measure?.value) return null;
  return `${measure.value.toLocaleString("en-GB")} ${measure.unit}`;
}

export function money(value: number | null | undefined, currencySymbol: string | undefined) {
  return value == null ? null : `${value.toFixed(2)} ${currencySymbol ?? ""}`.trim();
}

const compact = <T>(parts: (T | null | undefined | false | "")[]) => parts.filter(Boolean) as T[];

export function describeTimelineItem(item: TimelineItem, currencySymbol: string | undefined): TimelineEntryView {
  switch (item.type) {
    case "refill": {
      const { fuelVolume, odometer, consumption, cost } = item;
      const odo = distance(odometer);
      return {
        iconType: "refill",
        typeLabel: "Refill",
        title: `${fuelVolume.value} ${fuelVolume.unit}`,
        details: compact<TimelineDetail>([odo && { icon: "odoDistance", text: odo, srLabel: "Odometer" }]),
        metric: consumption?.value != null ? `${consumption.value.toFixed(1)} ${consumption.unit}` : null,
        cost: money(cost, currencySymbol),
      };
    }
    case "serviceRecord": {
      const { title, odometer, serviceProvider, partCount, cost } = item;
      const odo = distance(odometer);
      return {
        iconType: "service",
        typeLabel: "Service",
        title,
        details: compact<TimelineDetail>([
          odo && { icon: "odoDistance", text: odo, srLabel: "Odometer" },
          serviceProvider && { icon: "location", text: serviceProvider, srLabel: "Provider" },
          partCount > 0 && {
            icon: "toolcase",
            text: `${partCount} ${partCount === 1 ? "part" : "parts"}`,
          },
        ]),
        metric: null,
        cost: money(cost, currencySymbol),
      };
    }
    // A finished task is history, not a cancelled one — so no strike-through,
    // just a check tile and the word.
    case "todo":
      return {
        iconType: "todo",
        icon: "circleCheck",
        typeLabel: "Todo",
        title: item.title,
        details: [{ icon: "check", text: "Completed" }],
        metric: null,
        cost: money(item.cost, currencySymbol),
      };
  }
}

// ─── Grouping ────────────────────────────────────────────────────────────────

export type TimelineMonth = { key: string; label: string; items: TimelineItem[]; total: number };

/**
 * Consecutive runs by calendar month in the viewer's zone — the input is
 * already newest first, so each run is one month.
 *
 * A plain loop rather than `Map.groupBy`: the total is summed in the same pass,
 * and the bucket order has to follow the input's.
 */
export function groupByMonth(items: TimelineItem[]): TimelineMonth[] {
  const months: TimelineMonth[] = [];
  for (const item of items) {
    const date = new Date(item.timestamp);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    let month = months[months.length - 1];
    if (month?.key !== key) {
      month = {
        key,
        label: formatDate(date, { dateStyle: undefined, month: "long", year: "numeric" }),
        items: [],
        total: 0,
      };
      months.push(month);
    }
    month.items.push(item);
    month.total += item.cost ?? 0;
  }
  return months;
}
