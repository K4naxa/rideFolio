<script setup lang="ts">
/**
 * ConsumptionRangeStrip — one refill's consumption against the vehicle's own
 * distribution: an interquartile band, the median, and this refill's marker on
 * a shared track.
 *
 * PURELY PRESENTATIONAL
 * Takes a finished `RangeStripModel` and draws it. No queries, no statistics —
 * `buildRangeStrip` owns those, which keeps this component renderable from a
 * literal in a test and reusable outside the refill detail modal.
 *
 * WHY SVG WITH PERCENTAGE COORDINATES AND NO viewBox
 * The strip has to stretch horizontally while its bar heights and dot radii
 * stay put. A viewBox would scale both axes; `preserveAspectRatio="none"` would
 * stretch the dots into ellipses. Native SVG percentage coordinates resolve `x`
 * and `cx` against the rendered width while `height`, `r` and stroke stay in
 * px — so it is fluid with no ResizeObserver and nothing distorts.
 */
import { computed } from "vue";
import { formatStripValue, type RangeStripModel } from "@/features/refill/lib/consumption-stats";
import { STRIP_GEOMETRY, type StripVariant } from "@/features/refill/components/strip-geometry";

const props = withDefaults(
  defineProps<{
    model: RangeStripModel;
    /** Consumption unit symbol, for the screen-reader description. */
    unit?: string;
    /**
     * `full` adds the distribution dots. `compact` is track, band, median and
     * marker only, for callers that can only give the strip a narrow column —
     * the refill hero stacks instead, so it uses `full` at every width.
     */
    variant?: StripVariant;
    /** Animates on mount. Pair with the hero's rolling number. */
    animate?: boolean;
  }>(),
  { variant: "full", animate: false, unit: "" },
);

const isFull = computed(() => props.variant === "full");

const geo = computed(() => STRIP_GEOMETRY[props.variant]);

const DOT_ROW_CENTER = 31;
const DOT_LANE_SPACING = 4;
const DOT_RADIUS = 2;

const MARKER_WIDTH = 3;
const MEDIAN_WIDTH = 1.5;

/**
 * The three marks, named. Replaces the axis numbers: the exact figures live in
 * the card's info popover, so the strip only has to say what its colours mean.
 */
const LEGEND = [
  { key: "band", label: "Typical" },
  { key: "median", label: "Median" },
  { key: "marker", label: "This" },
] as const;

const bandWidthPct = computed(() => Math.max(props.model.band.toPct - props.model.band.fromPct, 0));

/**
 * Where the median sits *within the band*, as a percentage of the band's own
 * width — the origin the band grows out from on mount.
 */
const bandOriginPct = computed(() => {
  if (bandWidthPct.value <= 0) return 50;
  const offset = props.model.median.pct - props.model.band.fromPct;
  return Math.min(Math.max((offset / bandWidthPct.value) * 100, 0), 100);
});

const format = (value: number) => formatStripValue(props.model, value);

const description = computed(() => {
  const { current, band, median, sampleCount, isOutlier } = props.model;
  const unit = props.unit ? ` ${props.unit}` : "";
  return [
    `Consumption ${format(current.value)}${unit}.`,
    `Typical range ${format(band.from)} to ${format(band.to)}${unit},`,
    `median ${format(median.value)}${unit},`,
    `across ${sampleCount} refills.`,
    isOutlier ? "This refill falls outside the typical range." : "",
  ]
    .filter(Boolean)
    .join(" ");
});
</script>

<template>
  <div class="strip-root flex flex-col gap-1.5" data-testid="consumption-range-strip">
    <svg
      :height="geo.height"
      width="100%"
      :class="['range-strip', { 'range-strip--animate': props.animate }]"
      :style="{ '--band-origin': `${bandOriginPct}%` }"
      role="img"
      :aria-label="description"
    >
      <title>{{ description }}</title>

      <!-- Track -->
      <rect
        class="strip-track"
        x="0"
        :y="geo.trackY"
        width="100%"
        :height="geo.trackH"
        :rx="geo.trackH / 2"
      />

      <!-- Interquartile band: where half of this vehicle's refills land -->
      <rect
        class="strip-band"
        :x="`${props.model.band.fromPct}%`"
        :y="geo.trackY"
        :width="`${bandWidthPct}%`"
        :height="geo.trackH"
        rx="3"
      />

      <!-- Median -->
      <rect
        class="strip-median"
        :x="`${props.model.median.pct}%`"
        :y="geo.trackY"
        :width="MEDIAN_WIDTH"
        :height="geo.trackH"
        :transform="`translate(${-MEDIAN_WIDTH / 2}, 0)`"
      />

      <!-- Distribution of every non-outlier refill -->
      <g v-if="isFull" class="strip-dots">
        <circle
          v-for="(dot, index) in props.model.dots"
          :key="`${dot.pct}-${dot.lane}`"
          :cx="`${dot.pct}%`"
          :cy="DOT_ROW_CENTER + dot.lane * DOT_LANE_SPACING"
          :r="DOT_RADIUS"
          :style="{ '--dot-index': index }"
        />
      </g>

      <!-- This refill -->
      <rect
        class="strip-marker"
        :x="`${props.model.current.pct}%`"
        :y="geo.markerY"
        :width="MARKER_WIDTH"
        :height="geo.markerH"
        rx="1.5"
        :transform="`translate(${-MARKER_WIDTH / 2}, 0)`"
      />
    </svg>

    <!-- Names the three marks. The figures behind them live in the card's info
         popover, so the strip stays a picture rather than a table.
         aria-hidden: `description` already spells all of this out. -->
    <!-- `justify-start`, not `justify-between`: the legend is a caption, not an
         axis. Spread edge to edge under a full-width strip it reads as three
         floating fragments; grouped at the left it reads as one key. -->
    <ul class="strip-legend flex justify-center gap-6" aria-hidden="true">
      <li v-for="item in LEGEND" :key="item.key" class="flex items-center gap-1.5">
        <span :class="`swatch swatch--${item.key}`" />
        <span class="mono-label text-2xs">{{ item.label }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.strip-root {
  /* One source of truth for the band tint. The strip paints it over the track;
     the legend swatch rebuilds that same stack under itself. Change the alpha
     here and both follow. */
  --band-tint: color-mix(in srgb, var(--ui-primary-text) 20%, transparent);
}

.range-strip {
  display: block;
  overflow: visible;
}

.strip-track {
  fill: var(--ui-bg-accented);
}

/* --ui-primary-text, not --ui-primary: light mode splits the two olives, and
   the fill olive (#8C8351) at these alphas washes out to nothing on a white
   card. The text olive (#6E6535) is what the design tints both of these with,
   and in dark the two tokens are the same bone anyway. */
.strip-band {
  fill: var(--band-tint);
}

.strip-median {
  fill: var(--ui-text-muted);
}

.strip-dots circle {
  fill: color-mix(in srgb, var(--ui-primary-text) 38%, transparent);
}

.strip-marker {
  fill: var(--ui-primary-text);
}

/* ── Legend ─────────────────────────────────────────────────────────────────
   Each swatch is the shape of the mark it names, not a generic dot: the band
   is a rounded block, the median a hairline, this refill a capsule. Shape is
   what the eye matches back to the track, and it survives greyscale.
   Still allowed to wrap: at ~178px intrinsic width it fits any strip the hero
   gives it, but a narrow caller using `compact` should get two rows rather
   than a clipped third label.
   ────────────────────────────────────────────────────────────────────────── */
.strip-legend {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  list-style: none;
}

.swatch {
  display: block;
  flex: none;
}

/* The band is never seen against the card — it is always painted over the
   opaque track. Tinting the card directly would give the swatch a different
   colour from the thing it names, so the swatch rebuilds the stack: track
   underneath, the same tint on top. */
.swatch--band {
  width: 12px;
  height: 8px;
  border-radius: 2px;
  background-color: var(--ui-bg-accented);
  background-image: linear-gradient(var(--band-tint), var(--band-tint));
}

.swatch--median {
  width: 1.5px;
  height: 10px;
  background: var(--ui-text-muted);
}

.swatch--marker {
  width: 3px;
  height: 10px;
  border-radius: 1.5px;
  background: var(--ui-primary-text);
}

/* ── Entry animation ────────────────────────────────────────────────────────
   Only under `animate`, so the detail modal renders settled while the success
   modal plays alongside the hero's rolling number. The band grows out of the
   median, the marker rises out of the track just after, and the distribution
   fills in behind both.

   Transforms only — no geometry attributes — because CSS animation of SVG `x`
   and `width` is not portable across browsers, while `scaleX`/`scaleY` with
   `transform-box: fill-box` is.
   ────────────────────────────────────────────────────────────────────────── */
.range-strip--animate .strip-band {
  transform-box: fill-box;
  transform-origin: var(--band-origin, 50%) center;
  animation: band-grow 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.range-strip--animate .strip-median {
  animation: fade-in 300ms ease-out 260ms both;
}

.range-strip--animate .strip-marker {
  transform-box: fill-box;
  transform-origin: center;
  animation: marker-rise 520ms cubic-bezier(0.22, 1, 0.36, 1) 120ms both;
}

.range-strip--animate .strip-dots circle {
  animation: fade-in 260ms ease-out both;
  /* Capped so a long history still finishes with the number, not after it. */
  animation-delay: calc(180ms + min(var(--dot-index) * 8ms, 300ms));
}

.range-strip--animate ~ .strip-legend {
  animation: fade-in 300ms ease-out 380ms both;
}

@keyframes band-grow {
  from {
    transform: scaleX(0);
  }
}

@keyframes marker-rise {
  from {
    transform: scaleY(0.15);
    opacity: 0;
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .range-strip--animate :is(.strip-band, .strip-median, .strip-marker),
  .range-strip--animate .strip-dots circle,
  .range-strip--animate ~ .strip-legend {
    animation: none;
  }
}
</style>
