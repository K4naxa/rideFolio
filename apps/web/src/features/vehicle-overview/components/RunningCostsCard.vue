<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useElementSize } from "@vueuse/core";
import { TZDate } from "@date-fns/tz";
import { addMonths, differenceInCalendarMonths, startOfMonth, startOfQuarter } from "date-fns";
import { scaleBand, scaleLinear } from "d3-scale";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import { formatNumber } from "@/lib/utils";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useChartScrub } from "@/features/vehicle-overview/composables/useChartScrub";
import { isLabelledMonth, showsYears } from "@/features/vehicle-overview/lib/month-labels";

import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Empty, EmptyContent, EmptyTitle } from "@/components/ui/empty";

const props = defineProps<{
  /** Window start; null means from the vehicle's first logged expense. */
  from: Date | null;
  tz: string;
  rangeLabel: string;
}>();

const { currentVehicleId } = useCurrentVehicle();
const { currencySymbol } = useUserPreferences();
const timeline = useTimeline();

/*
 * Spend is read off the timeline rather than the refill series: the series only
 * carries anchored full-to-full periods, so partial refills and service work
 * would be missing from the bill. Refills are fuel; every service record is
 * "other". Todos have no cost column at all.
 */
const expenses = computed(() =>
  (timeline.data.value ?? []).filter((item) => item.vehicleId === currentVehicleId.value && item.type !== "todo"),
);

const firstExpenseAt = computed(() =>
  expenses.value.reduce<number | null>((min, item) => {
    const time = new Date(item.timestamp).getTime();
    return min === null || time < min ? time : min;
  }, null),
);

/** Past two years of months the bars get thinner than their gap, so "All" drops to quarters. */
const MAX_MONTHLY_BARS = 24;

const series = computed(() => {
  const now = new TZDate(new Date(), props.tz);
  const start = startOfMonth(new TZDate(new Date(props.from ?? firstExpenseAt.value ?? now), props.tz));
  const months = differenceInCalendarMonths(now, start) + 1;
  const quarterly = months > MAX_MONTHLY_BARS;
  const bucketOf = (instant: Date | number) =>
    (quarterly ? startOfQuarter : startOfMonth)(new TZDate(new Date(instant), props.tz)).getTime();

  const buckets: { start: number; fuel: number; other: number }[] = [];
  for (
    let cursor = new TZDate(bucketOf(start), props.tz);
    cursor <= now;
    cursor = addMonths(cursor, quarterly ? 3 : 1)
  ) {
    buckets.push({ start: cursor.getTime(), fuel: 0, other: 0 });
  }
  const byStart = new Map(buckets.map((bucket) => [bucket.start, bucket]));

  for (const item of expenses.value) {
    const bucket = byStart.get(bucketOf(new Date(item.timestamp)));
    if (!bucket) continue;
    if (item.type === "refill") bucket.fuel += item.cost ?? 0;
    else bucket.other += item.cost ?? 0;
  }

  const fuel = buckets.reduce((sum, bucket) => sum + bucket.fuel, 0);
  const other = buckets.reduce((sum, bucket) => sum + bucket.other, 0);

  // A running cost: quiet months count, but months before the vehicle was tracked do not.
  const firstMonth = firstExpenseAt.value === null ? null : startOfMonth(new TZDate(firstExpenseAt.value, props.tz));
  const trackedMonths = firstMonth === null ? 0 : Math.min(months, differenceInCalendarMonths(now, firstMonth) + 1);

  return { buckets, quarterly, fuel, other, total: fuel + other, trackedMonths };
});

const money = (value: number) => `${formatNumber(value, { maximumFractionDigits: 0 })} ${currencySymbol.value ?? ""}`;

const shortMonth = computed(() => new Intl.DateTimeFormat(undefined, { month: "short", timeZone: props.tz }));
const longMonth = computed(
  () => new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: props.tz }),
);

function bucketLabel(start: number, long = false) {
  const date = new TZDate(start, props.tz);
  if (series.value.quarterly) return `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
  return (long ? longMonth : shortMonth).value.format(start);
}

// --- geometry ---------------------------------------------------------------

const HEIGHT = 144;
const MARGIN = { top: 8, bottom: 20 };
const BAR_SHARE = 0.6;
const BAR_MAX_WIDTH = 28;
const SEGMENT_GAP = 2;
const RADIUS = 3;

const chartRef = useTemplateRef<HTMLDivElement>("chart");
const { width } = useElementSize(chartRef);
/** Room for the y labels. Mobile drops them — scrubbing reads the values — and gives the width to the bars. */
const isMobile = useIsMobile();
const plotWidth = computed(() => Math.max(width.value - (isMobile.value ? 0 : 36), 0));

const x = computed(() =>
  scaleBand<number>()
    .domain(series.value.buckets.map((bucket) => bucket.start))
    .range([0, plotWidth.value]),
);

const y = computed(() =>
  scaleLinear()
    .domain([0, Math.max(...series.value.buckets.map((bucket) => bucket.fuel + bucket.other), 1)])
    .range([HEIGHT - MARGIN.bottom, MARGIN.top])
    // A ~5-tick step keeps the top close to the tallest bar; a 2-tick step rounded 460 up to 600.
    .nice(5),
);

const gridlines = computed(() => {
  const [low, high] = y.value.domain() as [number, number];
  return [low, (low + high) / 2, high].map((value) => ({ value, y: Math.round(y.value(value)) + 0.5 }));
});

/** Rect with only its top corners rounded — the stack reads as one bar. */
function roundedTop(left: number, top: number, w: number, h: number) {
  const r = Math.min(RADIUS, w / 2, h);
  return `M${left},${top + h}V${top + r}A${r},${r} 0 0 1 ${left + r},${top}H${left + w - r}A${r},${r} 0 0 1 ${left + w},${top + r}V${top + h}Z`;
}

const bars = computed(() => {
  const bandwidth = x.value.bandwidth();
  const barWidth = Math.min(bandwidth * BAR_SHARE, BAR_MAX_WIDTH);
  const base = y.value(0);

  return series.value.buckets.map((bucket) => {
    const left = (x.value(bucket.start) ?? 0) + (bandwidth - barWidth) / 2;
    const fuelTop = y.value(bucket.fuel);
    const fuelHeight = base - fuelTop;
    const otherTop = y.value(bucket.fuel + bucket.other);
    // The gap only exists when there is a fuel segment to separate from.
    const otherHeight = Math.max(fuelTop - otherTop - (bucket.fuel > 0 ? SEGMENT_GAP : 0), bucket.other > 0 ? 1 : 0);

    return {
      fuel:
        bucket.fuel <= 0
          ? null
          : bucket.other > 0
            ? `M${left},${fuelTop}h${barWidth}v${fuelHeight}h${-barWidth}Z`
            : roundedTop(left, fuelTop, barWidth, fuelHeight),
      other: bucket.other > 0 ? roundedTop(left, otherTop, barWidth, otherHeight) : null,
    };
  });
});

const xLabels = computed(() => {
  const { buckets, quarterly } = series.value;
  const monthsInView = buckets.length * (quarterly ? 3 : 1);

  return buckets.flatMap((bucket) => {
    const date = new TZDate(bucket.start, props.tz);
    if (!isLabelledMonth(date.getMonth(), monthsInView)) return [];

    return [
      {
        x: (x.value(bucket.start) ?? 0) + x.value.bandwidth() / 2,
        text: showsYears(monthsInView) ? String(date.getFullYear()) : bucketLabel(bucket.start),
      },
    ];
  });
});

// --- scrub ------------------------------------------------------------------

const count = computed(() => series.value.buckets.length);
const { selected, handlers } = useChartScrub(count, (px) => Math.floor(px / (x.value.step() || 1)));

const selectedBucket = computed(() => (selected.value === null ? null : series.value.buckets[selected.value]));

const summary = computed(
  () =>
    `Running costs, ${props.rangeLabel === "All" ? "all time" : `last ${props.rangeLabel}`}: ${money(series.value.total)} in total, ` +
    `${money(series.value.fuel)} fuel and ${money(series.value.other)} other. Use left and right arrows to read each ${series.value.quarterly ? "quarter" : "month"}.`,
);

const isEmpty = computed(() => series.value.total === 0);
</script>

<template>
  <AppCard as="article" class="flex min-w-0 flex-col gap-3">
    <header aria-live="polite" class="flex flex-col gap-1">
      <AppMonoLabel as="h3">Running costs</AppMonoLabel>
      <span class="mono-data text-highlighted text-3xl font-medium">
        {{ money(selectedBucket ? selectedBucket.fuel + selectedBucket.other : series.total) }}
      </span>
      <span class="text-muted text-sm">
        <template v-if="selectedBucket">
          {{ bucketLabel(selectedBucket.start, true) }} · fuel {{ money(selectedBucket.fuel) }} · other
          {{ money(selectedBucket.other) }}
        </template>
        <template v-else-if="series.trackedMonths === 0">No costs logged yet</template>
        <template v-else>{{ money(series.total / series.trackedMonths) }} / month</template>
      </span>
    </header>

    <div ref="chart" class="relative h-36">
      <div v-if="timeline.isLoading.value" class="absolute inset-0 grid place-items-center">
        <Spinner class="text-muted size-8" />
      </div>
      <FetchError
        v-else-if="timeline.isError.value"
        title="Failed to load costs"
        :refetch="timeline.refetch"
        :isFetching="timeline.isFetching.value"
        class="absolute inset-0"
      />
      <Empty v-else-if="isEmpty" class="absolute inset-0 grid place-items-center">
        <EmptyContent>
          <EmptyTitle>No costs logged in this range</EmptyTitle>
        </EmptyContent>
      </Empty>

      <svg
        v-else-if="width > 0"
        :width="width"
        :height="HEIGHT"
        role="img"
        :aria-label="summary"
        tabindex="0"
        class="focus-visible:ring-primary/50 block touch-pan-y rounded-sm outline-none select-none focus-visible:ring-2"
        v-on="handlers"
      >
        <g>
          <line
            v-for="line in gridlines"
            :key="line.value"
            :x1="0"
            :x2="plotWidth"
            :y1="line.y"
            :y2="line.y"
            class="stroke-default"
            stroke-width="1"
          />
          <template v-if="!isMobile">
            <text
              v-for="line in gridlines"
              :key="`label-${line.value}`"
              :x="width"
              :y="line.y"
              dy="0.32em"
              text-anchor="end"
              class="fill-(--ui-text-muted) text-2xs tabular-nums"
            >
              {{ formatNumber(line.value, { notation: "compact" }) }}
            </text>
          </template>
        </g>

        <g
          v-for="(bar, index) in bars"
          :key="series.buckets[index]!.start"
          class="motion-safe:transition-opacity motion-safe:duration-150"
          :class="selected !== null && selected !== index ? 'opacity-35' : 'opacity-100'"
        >
          <path v-if="bar.fuel" :d="bar.fuel" class="fill-(--color-refill)" />
          <path v-if="bar.other" :d="bar.other" class="fill-(--ui-text-dimmed)" />
        </g>

        <text
          v-for="label in xLabels"
          :key="label.x"
          :x="label.x"
          :y="HEIGHT - 4"
          :text-anchor="label.x < 12 ? 'start' : label.x > plotWidth - 12 ? 'end' : 'middle'"
          class="fill-(--ui-text-muted) text-2xs"
        >
          {{ label.text }}
        </text>
      </svg>
    </div>

    <footer class="flex items-center gap-4">
      <span class="flex items-center gap-1.5">
        <span class="bg-(--color-refill) size-2 rounded-xs" />
        <span class="text-muted text-xs">Fuel</span>
      </span>
      <span class="flex items-center gap-1.5">
        <span class="size-2 rounded-xs bg-(--ui-text-dimmed)" />
        <span class="text-muted text-xs">Service &amp; other</span>
      </span>
    </footer>
  </AppCard>
</template>
