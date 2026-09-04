<script setup lang="ts">
/**
 * The activity-type filter. Three types plus "All", which is the zero-selection
 * state rather than a fourth type — so these are toggles, not a segmented
 * control.
 *
 * The pill is built to look like the tag in the ledger's Type column: same
 * mono, same 5px chip radius, same solid/outline pair. Ticking SERVICE here and
 * seeing SERVICE on a row is then one idea rather than two. Colour carries
 * selection and nothing else — outline is off, solid is on — which is why the
 * pills cannot simply reuse UBadge's per-type colouring.
 *
 * Types are inline while vehicles and dates sit behind buttons because the set
 * is fixed, tiny and the most-used of the three: inline what is small and
 * known, collapse what is unbounded or compound. That holds on both sizes — on
 * mobile these ride in a scrolling strip in the bar rather than disappearing
 * into the drawer with everything else.
 *
 * Wrapping is the caller's call, so it is not set here: the bar lets its
 * desktop row wrap and its mobile strip scroll, and the two would otherwise be
 * fighting this component over one property.
 */
import { cn } from "@/lib/utils.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";

const { eventTypes } = useTimelineFilters();

/**
 * `h-10` down to `lg:h-8`: the drawer renders these under a thumb and the bar
 * renders them under a cursor, and the two never appear at the same width.
 */
const pill = (active: boolean) =>
  cn(
    "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border px-3 lg:h-8",
    "font-mono text-2xs leading-none font-medium tracking-widest uppercase",
    "focus-visible:ring-primary transition-colors outline-none focus-visible:ring-2",
    active
      ? "bg-primary border-primary text-inverted"
      : "border-default text-toned hover:bg-accented hover:text-highlighted",
  );
</script>

<template>
  <div class="flex items-center gap-1.5">
    <button
      v-for="event in eventTypes"
      :key="event.id"
      type="button"
      :class="pill(event.isActive)"
      :aria-pressed="event.isActive"
      @click="event.onSelect()"
    >
      {{ event.label }}
      <span v-if="event.count !== undefined" class="tabular-nums opacity-60">
        {{ event.count }}
      </span>
    </button>
  </div>
</template>
