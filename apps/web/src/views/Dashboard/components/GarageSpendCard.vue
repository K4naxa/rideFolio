<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { useElementSize } from "@vueuse/core";
import { TZDate } from "@date-fns/tz";
import { addMonths, differenceInCalendarMonths, startOfMonth, startOfQuarter, subMonths } from "date-fns";
import { scaleBand, scaleLinear } from "d3-scale";

import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import { formatNumber } from "@/lib/utils";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useChartScrub } from "@/features/vehicle-overview/composables/useChartScrub";
import { isLabelledMonth, showsYears } from "@/features/vehicle-overview/lib/month-labels";

import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Empty, EmptyContent, EmptyTitle } from "@/components/ui/empty";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";

const { currencySymbol } = useUserPreferences();
const timeline = useTimeline();
const { data: vehicles } = useVehicles();

/*
 * The cost-bearing timeline types, in stacking order bottom to top. Todos carry
 * no cost. An expense type slots in here as a third entry once the timeline has one.
 */
const TYPES = [
  { key: "refill", label: "Fuel", fill: "fill-refill", swatch: "bg-refill" },
  { key: "serviceRecord", label: "Service", fill: "fill-service", swatch: "bg-service" },
] as const;

type CostType = (typeof TYPES)[number]["key"];
type Breakdown = Record<CostType, number>;
type Bucket = { start: number; total: number; byType: Breakdown; byVehicle: Record<string, Breakdown> };

const emptyBreakdown = (): Breakdown => ({ refill: 0, serviceRecord: 0 });

// --- range ------------------------------------------------------------------

type Range = 6 | 12 | "all";
const range = ref<Range>(12);
const rangeOptions = [
  { label: "6M", value: 6 },
  { label: "12M", value: 12 },
  { label: "All", value: "all" },
];

// Month boundaries are cut in the viewer's zone (ADR 0001), same as the Overview cards.
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

const from = computed(() =>
  range.value === "all" ? null : startOfMonth(subMonths(new TZDate(new Date(), tz), range.value - 1)),
);

// --- data -------------------------------------------------------------------

const expenses = computed(() =>
  (timeline.data.value ?? []).flatMap((item) =>
    item.type !== "todo" && item.cost ? [{ ...item, type: item.type as CostType, cost: item.cost }] : [],
  ),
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
  const now = new TZDate(new Date(), tz);
  const start = startOfMonth(new TZDate(new Date(from.value ?? firstExpenseAt.value ?? now), tz));
  const months = differenceInCalendarMonths(now, start) + 1;
  const quarterly = months > MAX_MONTHLY_BARS;
  const bucketOf = (instant: Date | number) =>
    (quarterly ? startOfQuarter : startOfMonth)(new TZDate(new Date(instant), tz)).getTime();

  const buckets: Bucket[] = [];
  for (let cursor = new TZDate(bucketOf(start), tz); cursor <= now; cursor = addMonths(cursor, quarterly ? 3 : 1)) {
    buckets.push({ start: cursor.getTime(), total: 0, byType: emptyBreakdown(), byVehicle: {} });
  }
  const byStart = new Map(buckets.map((bucket) => [bucket.start, bucket]));

  for (const item of expenses.value) {
    const bucket = byStart.get(bucketOf(new Date(item.timestamp)));
    if (!bucket) continue;
    bucket.total += item.cost;
    bucket.byType[item.type] += item.cost;
    (bucket.byVehicle[item.vehicleId] ??= emptyBreakdown())[item.type] += item.cost;
  }

  // Quiet months count towards the average, months before anything was logged do not.
  const firstMonth = firstExpenseAt.value === null ? null : startOfMonth(new TZDate(firstExpenseAt.value, tz));
  const trackedMonths =
    firstMonth === null ? 0 : Math.max(Math.min(months, differenceInCalendarMonths(now, firstMonth) + 1), 0);

  return { buckets, quarterly, trackedMonths };
});

/** Totals over a set of buckets: the whole range at rest, one bucket while scrubbing. */
function summarize(buckets: Bucket[]) {
  const byType = emptyBreakdown();
  const byVehicle = new Map<string, Breakdown>();
  let total = 0;

  for (const bucket of buckets) {
    total += bucket.total;
    for (const { key } of TYPES) byType[key] += bucket.byType[key];
    for (const [vehicleId, breakdown] of Object.entries(bucket.byVehicle)) {
      const sum = byVehicle.get(vehicleId) ?? emptyBreakdown();
      for (const { key } of TYPES) sum[key] += breakdown[key];
      byVehicle.set(vehicleId, sum);
    }
  }

  return { total, byType, byVehicle };
}

const rangeSummary = computed(() => summarize(series.value.buckets));

const money = (value: number) => `${formatNumber(value, { maximumFractionDigits: 0 })} ${currencySymbol.value ?? ""}`;

const shortMonth = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: tz });
const longMonth = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: tz });

function bucketLabel(start: number, long = false) {
  const date = new TZDate(start, tz);
  if (series.value.quarterly) return `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
  return (long ? longMonth : shortMonth).format(start);
}

// --- geometry ---------------------------------------------------------------

const HEIGHT = 144;
const MARGIN = { top: 8, bottom: 20 };
const BAR_SHARE = 0.4;
const BAR_MAX_WIDTH = 18;
const SEGMENT_GAP = 2;
const RADIUS = 3;

const chartRef = useTemplateRef<HTMLDivElement>("chart");
const { width } = useElementSize(chartRef);
/** Room for the y labels. Mobile drops them, as on the Overview — scrubbing reads the values. */
const isMobile = useIsMobile();
const plotWidth = computed(() => Math.max(width.value - (isMobile.value ? 0 : 36), 0));

const x = computed(() =>
  scaleBand<number>()
    .domain(series.value.buckets.map((bucket) => bucket.start))
    .range([0, plotWidth.value]),
);

const y = computed(() =>
  scaleLinear()
    .domain([0, Math.max(...series.value.buckets.map((bucket) => bucket.total), 1)])
    .range([HEIGHT - MARGIN.bottom, MARGIN.top])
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

/** One path per non-zero type, bottom to top, with a gap between them and only the top one rounded. */
const bars = computed(() => {
  const bandwidth = x.value.bandwidth();
  const barWidth = Math.min(bandwidth * BAR_SHARE, BAR_MAX_WIDTH);

  return series.value.buckets.map((bucket) => {
    const left = (x.value(bucket.start) ?? 0) + (bandwidth - barWidth) / 2;
    const visible = TYPES.filter((type) => bucket.byType[type.key] > 0);
    let sum = 0;

    return visible.map((type, index) => {
      const bottom = y.value(sum) - (index > 0 ? SEGMENT_GAP : 0);
      sum += bucket.byType[type.key];
      const height = Math.max(bottom - y.value(sum), 1);
      const top = bottom - height;

      return {
        key: type.key,
        fill: type.fill,
        d:
          index === visible.length - 1
            ? roundedTop(left, top, barWidth, height)
            : `M${left},${top}h${barWidth}v${height}h${-barWidth}Z`,
      };
    });
  });
});

const xLabels = computed(() => {
  const { buckets, quarterly } = series.value;
  const monthsInView = buckets.length * (quarterly ? 3 : 1);

  return buckets.flatMap((bucket) => {
    const date = new TZDate(bucket.start, tz);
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

/** What the headline, legend and vehicle rows read: the scrubbed bucket, or the whole range. */
const shown = computed(() => (selectedBucket.value ? summarize([selectedBucket.value]) : rangeSummary.value));

/** Types with spend in the range; the legend keeps them while scrubbing so it doesn't jump. */
const legend = computed(() =>
  TYPES.filter((type) => rangeSummary.value.byType[type.key] > 0).map((type) => {
    const value = shown.value.byType[type.key];
    const share = shown.value.total > 0 ? Math.round((value / shown.value.total) * 100) : null;
    return { ...type, value, share };
  }),
);

const vehicleName = computed(() => new Map((vehicles.value ?? []).map((vehicle) => [vehicle.id, vehicle.name])));

const TOP_VEHICLES = 3;

/*
 * One row per vehicle with spend in the range, sorted by the range total. Past
 * TOP_VEHICLES the rest fold into a trailing "other" row. The order and grouping
 * stay put while scrubbing so rows don't reshuffle under a dragging finger; only
 * the values and bar widths follow the selection.
 */
const rows = computed(() => {
  const order = [...rangeSummary.value.byVehicle]
    .sort(([, a], [, b]) => b.refill + b.serviceRecord - (a.refill + a.serviceRecord))
    .map(([vehicleId]) => vehicleId);

  // An "other" row holding a single vehicle would only hide its name, so fold from two up.
  const shownCount = order.length > TOP_VEHICLES + 1 ? TOP_VEHICLES : order.length;
  const groups = order.slice(0, shownCount).map((vehicleId) => ({
    key: vehicleId,
    name: vehicleName.value.get(vehicleId) ?? "—",
    vehicleIds: [vehicleId],
  }));
  const rest = order.slice(shownCount);
  if (rest.length > 0) groups.push({ key: "other", name: `Other (${rest.length})`, vehicleIds: rest });

  const values = groups.map((group) => {
    const breakdown = emptyBreakdown();
    for (const vehicleId of group.vehicleIds) {
      const shownBreakdown = shown.value.byVehicle.get(vehicleId);
      if (shownBreakdown) for (const { key } of TYPES) breakdown[key] += shownBreakdown[key];
    }
    return { ...group, breakdown, total: TYPES.reduce((sum, type) => sum + breakdown[type.key], 0) };
  });
  const max = Math.max(...values.map((row) => row.total), 0);

  return values.map((row) => ({
    ...row,
    width: max > 0 ? (row.total / max) * 100 : 0,
    segments: TYPES.filter((type) => row.breakdown[type.key] > 0).map((type) => ({
      key: type.key,
      swatch: type.swatch,
      value: row.breakdown[type.key],
    })),
  }));
});

const summary = computed(
  () =>
    `Garage spend, ${range.value === "all" ? "all time" : `last ${range.value} months`}: ${money(rangeSummary.value.total)} in total, ` +
    legend.value.map((type) => `${money(rangeSummary.value.byType[type.key])} ${type.label.toLowerCase()}`).join(", ") +
    `. Use left and right arrows to read each ${series.value.quarterly ? "quarter" : "month"}.`,
);

const isEmpty = computed(() => rangeSummary.value.total === 0);
</script>

<template>
  <section>
    <header class="mb-2 flex gap-2 items-center">
      <LogTypeIcon class="size-8 text-primary bg-primary/10" icon="stats" />

      <h3>Garage spend</h3>
    </header>
    <AppCard as="article" class="flex min-w-0 flex-col gap-3 min-h-80">
      <div class="flex items-start justify-between gap-4">
        <header aria-live="polite" class="flex min-w-0 flex-col gap-1">
          <span class="mono-data text-highlighted text-3xl font-medium">{{ money(shown.total) }}</span>
          <span class="text-muted text-sm">
            <template v-if="selectedBucket">
              {{ bucketLabel(selectedBucket.start, true) }}
            </template>
            <template v-else-if="series.trackedMonths === 0">No costs logged yet</template>
            <template v-else> {{ money(rangeSummary.total / series.trackedMonths) }} / month </template>
          </span>
        </header>

        <UTabs v-model="range" variant="link" color="primary" size="xs" :content="false" :items="rangeOptions" />
      </div>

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
            <EmptyTitle>
              {{
                firstExpenseAt === null ? "Log a refill or service to see your spend" : "No costs logged in this range"
              }}
            </EmptyTitle>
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
            <path v-for="segment in bar" :key="segment.key" :d="segment.d" :class="segment.fill" />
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

      <footer v-if="!isEmpty" class="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span v-for="type in legend" :key="type.key" class="flex items-center gap-1.5 text-xs">
          <span class="size-2 rounded-xs" :class="type.swatch" />
          <span class="text-muted">{{ type.label }}</span>
          <span class="mono-data">
            {{ money(type.value) }}<template v-if="type.share !== null"> · {{ type.share }}%</template>
          </span>
        </span>
      </footer>

      <!-- A single vehicle's row would only repeat the legend. -->
      <ul v-if="!isEmpty && rows.length > 1" class="border-default flex flex-col gap-2.5 border-t pt-3">
        <li
          v-for="row in rows"
          :key="row.key"
          class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]"
        >
          <span class="text-highlighted truncate text-sm font-medium">{{ row.name }}</span>
          <!-- Under the name on mobile, between name and total from sm up. -->
          <div class="col-span-2 row-start-2 flex h-2 sm:col-span-1 sm:row-start-auto">
            <div
              class="flex h-full gap-0.5 motion-safe:transition-width motion-safe:duration-150"
              :style="{ width: `${row.width}%` }"
            >
              <span
                v-for="segment in row.segments"
                :key="segment.key"
                class="h-full min-w-0.5 basis-0 rounded-full"
                :class="segment.swatch"
                :style="{ flexGrow: segment.value }"
              />
            </div>
          </div>
          <span class="mono-data text-right text-sm" :class="row.total > 0 ? 'text-default' : 'text-dimmed'">
            {{ money(row.total) }}
          </span>
        </li>
      </ul>
    </AppCard>
  </section>
</template>
