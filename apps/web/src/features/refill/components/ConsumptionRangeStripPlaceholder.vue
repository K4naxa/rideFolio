<script setup lang="ts">
/**
 * ConsumptionRangeStripPlaceholder — what stands in for the range strip while
 * it cannot be drawn.
 *
 * WHY IT EXISTS
 * The consumption card reserves half its width for the strip. Without this the
 * card renders as a lone number against dead space whenever the series is still
 * in flight, the vehicle has too little history for quartiles, or the request
 * failed — which reads as a bug rather than as a state.
 *
 * It draws the same empty track at the same offsets as the real strip, so the
 * card keeps its height and nothing reflows when the data lands.
 *
 * DELIBERATELY NO FAKE DATA
 * No ghost band, no sample marker. A placeholder that mimics the real shape
 * would read as a statistical claim about a vehicle we have no statistics for.
 * An empty track and an honest caption are the whole design.
 */
import { computed } from "vue";
import { STRIP_GEOMETRY, type StripVariant } from "@/features/refill/components/strip-geometry";

const props = withDefaults(
  defineProps<{
    /**
     * `loading` — the vehicle's series has not arrived yet.
     * `insufficient` — too few refills to support quartiles.
     * `unavailable` — the series could not be loaded.
     */
    status: "loading" | "insufficient" | "unavailable";
    /** How many more refills are needed. Only meaningful for `insufficient`. */
    refillsNeeded?: number;
    variant?: StripVariant;
  }>(),
  { variant: "full", refillsNeeded: 0 },
);

const geo = computed(() => STRIP_GEOMETRY[props.variant]);
const isFull = computed(() => props.variant === "full");

/** Shared by the caption and the description so the two cannot disagree. */
const refillsRemaining = computed(
  () => `${props.refillsNeeded} more ${props.refillsNeeded === 1 ? "refill" : "refills"}`,
);

const caption = computed(() => {
  if (props.status === "loading") return "Loading history";
  if (props.status === "unavailable") return "Range unavailable";

  // The mono label is uppercased and widely tracked, so the compact variant has
  // room for the count alone and nothing else.
  return isFull.value ? `Typical range after ${refillsRemaining.value}` : refillsRemaining.value;
});

/** Screen readers get the reason in full, not the abbreviated caption. */
const description = computed(() => {
  if (props.status === "loading") return "Loading consumption history";
  if (props.status === "unavailable") return "Consumption history could not be loaded";
  return `Not enough history for a typical range yet — ${refillsRemaining.value} needed`;
});
</script>

<template>
  <div
    class="flex flex-col gap-1.5"
    :class="{ 'animate-pulse': props.status === 'loading' }"
    data-testid="consumption-range-strip-placeholder"
    :data-status="props.status"
  >
    <svg :height="geo.height" width="100%" role="img" :aria-label="description">
      <title>{{ description }}</title>
      <rect
        class="placeholder-track"
        x="0"
        :y="geo.trackY"
        width="100%"
        :height="geo.trackH"
        :rx="geo.trackH / 2"
      />
    </svg>

    <!-- aria-hidden: `description` already carries this, unabbreviated. -->
    <span class="mono-label" aria-hidden="true">{{ caption }}</span>
  </div>
</template>

<style scoped>
svg {
  display: block;
}

.placeholder-track {
  fill: var(--ui-bg-accented);
}

@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none;
  }
}
</style>
