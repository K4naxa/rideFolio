<script setup lang="ts">
import { computed, useId, useTemplateRef } from "vue";
import { useElementSize } from "@vueuse/core";
import { TZDate } from "@date-fns/tz";
import { addMonths, differenceInCalendarMonths, startOfMonth } from "date-fns";
import { scaleLinear, scaleTime } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import {
  aggregateConsumption,
  calculateConsumption,
  CONVERSION_FACTORS,
  type RefillSeriesPoint,
} from "@repo/validation";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useVehicleRefillSeries } from "@/lib/queries/vehicles/vehicle-queries";
import { formatNumber } from "@/lib/utils";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { MIN_SAMPLE_FOR_BAND, summarize } from "@/features/refill/lib/consumption-stats";
import { useChartScrub } from "@/features/vehicle-overview/composables/useChartScrub";
import { isLabelledMonth, showsYears } from "@/features/vehicle-overview/lib/month-labels";

import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Empty, EmptyContent, EmptyTitle } from "@/components/ui/empty";

const props = defineProps<{
  /** Window start; null means the whole series. */
  from: Date | null;
  tz: string;
  rangeLabel: string;
}>();

const { currentVehicleId, currentVehicle } = useCurrentVehicle();
const { currencySymbol } = useUserPreferences();
const refillSeries = useVehicleRefillSeries(currentVehicleId);

const ROLLING_WINDOW = 2;

type Interval = { date: Date; value: number; rolling: number | null; outlier: boolean };

/*
 * One point per full-to-full interval, straight from the refill series — never
 * bucketed into months, which would invent a smooth trend the tanks don't show.
 *
 * The rolling average runs over the whole series before the window is cut, so
 * the first interval in a 6-month view still averages with the ones before it.
 * It sums the intervals' distance and fuel before dividing, like every other
 * consumption figure in the app, so a short tank can't swing it.
 *
 * Outliers — outside the Tukey fences of the vehicle's whole history, so the
 * verdict doesn't change with the range — are left out of the rolling average
 * and the axis fit. One partial logged as full would otherwise lift the area for
 * a whole window and flatten everything else. Scrubbing still reads its real
 * value. Below MIN_SAMPLE_FOR_BAND tanks quartiles are noise, so nothing is an
 * outlier.
 */
const windowPoints = computed(() => {
  const points = refillSeries.data.value?.points ?? [];
  return props.from ? points.filter((point) => new Date(point.date) >= props.from!) : points;
});

const unitCode = computed(() => refillSeries.data.value?.units.consumptionUnitCode);

const intervals = computed<Interval[]>(() => {
  const unit = unitCode.value;
  if (!unit) return [];

  const measured = (refillSeries.data.value?.points ?? []).flatMap((point) => {
    const value = calculateConsumption(point, unit).value;
    return value === null ? [] : [{ point, value, date: new Date(point.date) }];
  });

  const fence = measured.length < MIN_SAMPLE_FOR_BAND ? null : summarize(measured.map((m) => m.value));
  const recent: RefillSeriesPoint[] = [];

  return measured.flatMap(({ point, value, date }) => {
    const outlier = !!fence && (value < fence.fenceLo || value > fence.fenceHi);
    if (!outlier) {
      recent.push(point);
      if (recent.length > ROLLING_WINDOW) recent.shift();
    }
    if (props.from && date < props.from) return [];

    const rolling = recent.length === ROLLING_WINDOW ? aggregateConsumption(recent, unit).value : null;
    return [{ date, value, rolling, outlier }];
  });
});

const average = computed(() => (unitCode.value ? aggregateConsumption(windowPoints.value, unitCode.value) : null));

const distanceUnit = computed(() => currentVehicle.value?.odometerData.unit ?? "km");

/**
 * Fuel cost per 100 km/mi, or per hour on an hour meter.
 * Complete-case: unpriced intervals leave both sums.
 */
const costRate = computed(() => {
  const priced = windowPoints.value.filter((point) => point.validPeriodCost !== null && point.validUnits);
  const units = priced.reduce((sum, point) => sum + point.validUnits!, 0);
  if (units <= 0) return null;

  const perUnit = priced.reduce((sum, point) => sum + point.validPeriodCost!, 0) / units;
  if (distanceUnit.value === "h") return { value: perUnit, per: "h" };
  // Series distance is normalized to km; a mile vehicle reads its rate per 100 mi.
  const perHundred = perUnit * 100 * (distanceUnit.value === "mi" ? CONVERSION_FACTORS.KM_PER_MILE : 1);
  return { value: perHundred, per: `100 ${distanceUnit.value}` };
});

const fmt = (value: number) => formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const unitLabel = computed(() => average.value?.unit ?? "");

// --- geometry ---------------------------------------------------------------

const HEIGHT = 144;
const MARGIN = { top: 8, bottom: 20, left: 4 };
/** Room for the y labels. Mobile drops them — scrubbing reads the values — and gives the width to the chart. */
const isMobile = useIsMobile();
const labelGutter = computed(() => (isMobile.value ? 0 : 36));
const FLOOR = HEIGHT - MARGIN.bottom;

const chartRef = useTemplateRef<HTMLDivElement>("chart");
const { width } = useElementSize(chartRef);
const plotRight = computed(() => Math.max(width.value - labelGutter.value, MARGIN.left));

/**
 * First refuel to last, not range start to today: the area can only exist
 * between refuels, and on a card this small the empty lead-in and tail read as
 * wasted width rather than as "no data yet". One refuel gets a month either side.
 */
const xDomain = computed<[Date, Date]>(() => {
  const first = intervals.value[0]?.date ?? new Date();
  const last = intervals.value.at(-1)?.date ?? first;
  if (last.getTime() > first.getTime()) return [first, last];
  const month = 1000 * 60 * 60 * 24 * 30;
  return [new Date(first.getTime() - month), new Date(first.getTime() + month)];
});

const x = computed(() =>
  scaleTime()
    .domain(xDomain.value)
    .range([MARGIN.left, plotRight.value - MARGIN.left]),
);

/**
 * Fitted to the data, not pinned to zero — the spread is what's worth reading.
 *
 * Rounded out to a ~5-tick step, then gridlined at low/mid/high. Rounding to a
 * 2-tick step (what the three gridlines suggest) snapped a 4–16 spread to 0–20.
 */
const y = computed(() => {
  const values = intervals.value.flatMap((d) => [
    ...(d.outlier ? [] : [d.value]),
    ...(d.rolling === null ? [] : [d.rolling]),
  ]);
  if (average.value?.value != null) values.push(average.value.value);
  if (values.length === 0) values.push(0);

  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = Math.max((high - low) * 0.1, Math.abs(high) * 0.02, 0.05);

  return scaleLinear()
    .domain([low >= 0 ? Math.max(low - pad, 0) : low - pad, high + pad])
    .range([FLOOR, MARGIN.top])
    .nice(5);
});

const gridlines = computed(() => {
  const [low, high] = y.value.domain() as [number, number];
  return [low, (low + high) / 2, high].map((value) => ({ value, y: Math.round(y.value(value)) + 0.5 }));
});

/** Every refuel's position; drawn only as the fallback below, but always what the scrub snaps to. */
const dots = computed(() =>
  intervals.value.map((d) => ({ cx: x.value(d.date), cy: Math.min(Math.max(y.value(d.value), MARGIN.top), FLOOR) })),
);

// Monotone only: basis/natural curves overshoot and draw peaks that aren't in the data.
const rollingPath = computed(
  () =>
    line<Interval>()
      .defined((d) => d.rolling !== null)
      .x((d) => x.value(d.date))
      .y((d) => y.value(d.rolling!))
      .curve(curveMonotoneX)(intervals.value) ?? "",
);

const rollingArea = computed(
  () =>
    area<Interval>()
      .defined((d) => d.rolling !== null)
      .x((d) => x.value(d.date))
      .y0(FLOOR)
      .y1((d) => y.value(d.rolling!))
      .curve(curveMonotoneX)(intervals.value) ?? "",
);

const gradientId = useId();

const hasRolling = computed(() => intervals.value.some((d) => d.rolling !== null));
// The area has nothing to draw until the rolling average exists (a new vehicle), so it falls back to dots.
const showDots = computed(() => !hasRolling.value);
const averageY = computed(() => (average.value?.value == null ? null : Math.round(y.value(average.value.value)) + 0.5));

const xLabels = computed(() => {
  const [start, end] = x.value.domain() as [Date, Date];
  const monthsInView = differenceInCalendarMonths(new TZDate(end, props.tz), new TZDate(start, props.tz)) + 1;
  const format = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: props.tz });

  const labels: { x: number; text: string }[] = [];
  for (let cursor = startOfMonth(new TZDate(start, props.tz)); cursor <= end; cursor = addMonths(cursor, 1)) {
    if (cursor < start || !isLabelledMonth(cursor.getMonth(), monthsInView)) continue;
    labels.push({
      x: x.value(cursor),
      text: showsYears(monthsInView) ? String(cursor.getFullYear()) : format.format(cursor),
    });
  }
  return labels;
});

// --- scrub ------------------------------------------------------------------

const count = computed(() => intervals.value.length);
const { selected, handlers } = useChartScrub(count, (px) => {
  // Nearest dot by x; intervals are few enough that a scan beats a bisect's bookkeeping.
  let best = 0;
  dots.value.forEach((dot, index) => {
    if (Math.abs(dot.cx - px) < Math.abs(dots.value[best]!.cx - px)) best = index;
  });
  return best;
});

const selectedInterval = computed(() => (selected.value === null ? null : intervals.value[selected.value]));
const headlineValue = computed(() => selectedInterval.value?.value ?? average.value?.value ?? null);

/** Where the scrub marker sits: on the line, or on the dot while there is no line yet. */
const selectedMarker = computed(() => {
  if (selected.value === null) return null;
  const dot = dots.value[selected.value]!;
  const rolling = intervals.value[selected.value]!.rolling;
  return showDots.value || rolling === null ? dot : { cx: dot.cx, cy: y.value(rolling) };
});

const dateFormat = computed(
  () => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: props.tz }),
);

const summary = computed(
  () =>
    `Consumption per refuel, ${props.rangeLabel === "All" ? "all time" : `last ${props.rangeLabel}`}: ` +
    `${intervals.value.length} refuels averaging ${average.value?.value == null ? "—" : `${fmt(average.value.value)} ${unitLabel.value}`}. ` +
    `Use left and right arrows to read each refuel.`,
);

const hasAnyInterval = computed(() => (refillSeries.data.value?.points.length ?? 0) > 0);
</script>

<template>
  <AppCard as="article" class="flex min-w-0 flex-col gap-3">
    <header aria-live="polite" class="flex flex-col gap-1">
      <AppMonoLabel as="h3">Consumption · per refuel</AppMonoLabel>
      <span class="mono-data text-3xl font-medium text-highlighted">
        <template v-if="headlineValue !== null"
          >{{ fmt(headlineValue) }} <span class="text-base text-muted"> {{ unitLabel }}</span></template
        >
        <template v-else>—</template>
      </span>
      <span class="min-h-4 text-sm text-muted">
        <template v-if="selectedInterval">
          {{ dateFormat.format(selectedInterval.date) }}
          <template v-if="selectedInterval.rolling !== null">
            · rolling avg {{ fmt(selectedInterval.rolling) }}</template
          >
        </template>
        <template v-else>
          <template v-if="costRate">{{ fmt(costRate.value) }} {{ currencySymbol }} / {{ costRate.per }}</template>
        </template>
      </span>
    </header>

    <div ref="chart" class="relative h-36">
      <div v-if="refillSeries.isLoading.value" class="absolute inset-0 grid place-items-center">
        <Spinner class="size-8 text-muted" />
      </div>
      <FetchError
        v-else-if="refillSeries.isError.value"
        title="Failed to load consumption"
        :refetch="refillSeries.refetch"
        :isFetching="refillSeries.isFetching.value"
        class="absolute inset-0"
      />
      <Empty v-else-if="intervals.length === 0" class="absolute inset-0 grid place-items-center">
        <EmptyContent>
          <EmptyTitle>
            {{ hasAnyInterval ? "No full-tank refuels in this range" : "Log two full-tank refills to see consumption" }}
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
        class="block touch-pan-y rounded-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/50"
        v-on="handlers"
      >
        <defs>
          <linearGradient :id="gradientId" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" class="[stop-color:var(--ui-primary)]" stop-opacity="0.28" />
            <stop offset="100%" class="[stop-color:var(--ui-primary)]" stop-opacity="0" />
          </linearGradient>
        </defs>

        <g>
          <line
            v-for="grid in gridlines"
            :key="grid.value"
            :x1="0"
            :x2="plotRight"
            :y1="grid.y"
            :y2="grid.y"
            class="stroke-(--ui-border)"
            stroke-width="1"
          />
          <template v-if="!isMobile">
            <text
              v-for="grid in gridlines"
              :key="`label-${grid.value}`"
              :x="width"
              :y="grid.y"
              dy="0.32em"
              text-anchor="end"
              class="fill-(--ui-text-muted) text-[10px] tabular-nums"
            >
              {{ formatNumber(grid.value, { maximumFractionDigits: 1 }) }}
            </text>
          </template>
        </g>

        <path v-if="hasRolling" :d="rollingArea" :fill="`url(#${gradientId})`" />

        <line
          v-if="averageY !== null"
          :x1="0"
          :x2="plotRight"
          :y1="averageY"
          :y2="averageY"
          class="stroke-(--ui-text-dimmed)"
          stroke-width="1"
          stroke-dasharray="3 3"
        />

        <line
          v-if="selectedMarker"
          :x1="selectedMarker.cx"
          :x2="selectedMarker.cx"
          :y1="MARGIN.top"
          :y2="FLOOR"
          class="stroke-(--ui-border-accented)"
          stroke-width="1"
        />

        <template v-if="showDots">
          <circle
            v-for="(dot, index) in dots"
            :key="index"
            :cx="dot.cx"
            :cy="dot.cy"
            :r="selected === index ? 4 : 2.5"
            :class="selected === index ? 'fill-(--ui-text-highlighted)' : 'fill-(--ui-text-dimmed)'"
          />
        </template>

        <path
          v-if="hasRolling"
          :d="rollingPath"
          fill="none"
          class="stroke-primary"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <circle
          v-if="selectedMarker && !showDots"
          :cx="selectedMarker.cx"
          :cy="selectedMarker.cy"
          r="4"
          class="fill-primary stroke-(--ui-bg)"
          stroke-width="2"
        />

        <text
          v-for="label in xLabels"
          :key="label.x"
          :x="label.x"
          :y="HEIGHT - 4"
          :text-anchor="label.x < 12 ? 'start' : label.x > plotRight - 12 ? 'end' : 'middle'"
          class="fill-(--ui-text-muted) text-2xs"
        >
          {{ label.text }}
        </text>
      </svg>
    </div>

    <footer class="flex items-center gap-4">
      <span v-if="hasRolling" class="flex items-center gap-1.5">
        <span class="h-0.5 w-3.5 rounded-full bg-primary" />
        <span class="text-xs text-muted">Rolling avg ({{ ROLLING_WINDOW }} fills)</span>
      </span>
      <span v-if="showDots" class="flex items-center gap-1.5">
        <span class="size-1.5 rounded-full bg-(--ui-text-dimmed)" />
        <span class="text-xs text-muted">Single refuel</span>
      </span>
      <span class="flex items-center gap-1.5">
        <span class="w-3.5 border-t border-dashed border-(--ui-text-dimmed)!" />
        <span class="text-xs text-muted">Average</span>
      </span>
    </footer>
  </AppCard>
</template>
