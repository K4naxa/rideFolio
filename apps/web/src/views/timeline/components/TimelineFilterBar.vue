<script setup lang="ts">
/**
 * The timeline's filter bar — the top tier of the ledger.
 *
 * It sits inside the card, above the column header, on the same `--row-px`
 * rhythm, so the page reads as four tiers of one document: bar, column header,
 * month band, rows. It is chrome in what it does, not in how it looks.
 *
 * Sticky rather than a contained scroller. The whole app scrolls its body —
 * AuthLayout's stack navigation measures `window.scrollY` to pin the outgoing
 * pane, and the router's scroll restoration works on the window — so a nested
 * scroll container here would be the app's only one for primary content, and
 * would quietly break both. `--filter-bar-h` is published by the card so the
 * month bands park underneath this bar rather than behind it.
 *
 * A solid surface rather than the `fade-backdrop` veil VehicleLayout uses: that
 * veil bleeds past its own bottom edge to feather the content going under it,
 * and what goes under this one is a month band that has come to rest 0px below
 * — it would sit permanently tinted and blurred.
 *
 * Mobile keeps the same rule as desktop rather than collapsing everything: the
 * type pills ride in a scrolling strip, and only the two unbounded filters —
 * vehicles and dates — go behind the drawer button pinned beside it. Hiding all
 * three left that button alone on an otherwise empty band, doing an unexplained
 * job; sat at the end of the filters it does not fit, it reads as "the rest".
 *
 * The height is measured rather than declared. A vehicle name, a four-digit
 * count or a larger browser font can all push this onto a second line, and a
 * bar whose real height disagreed with `--filter-bar-h` would leave the month
 * bands parked over it or floating under it. Measuring is what lets the desktop
 * group wrap freely instead of being budgeted against a width nobody controls.
 */
import { computed, useTemplateRef, watch } from "vue";
import { useElementSize } from "@vueuse/core";
import Icon from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import { useTimelineDateRange } from "../composables/useTimelineDateRange.ts";
import TimelineDateFilter from "./TimelineDateFilter.vue";
import TimelineFilterDrawer from "./TimelineFilterDrawer.vue";
import TimelineTypeFilter from "./TimelineTypeFilter.vue";
import TimelineVehicleFilter from "./TimelineVehicleFilter.vue";

const emit = defineEmits<{ heightChange: [number] }>();

const root = useTemplateRef<HTMLElement>("root");

/**
 * `border-box`, not the default content box: what the month bands need to clear
 * is the bar's outer edge, and the content box leaves out this bar's padding and
 * its bottom hairline — some 17px of it, which is exactly how far under the bar
 * the bands would then sit. Rounded because a fractional offset leaves a sliver
 * of scrolling rows visible between the two.
 */
const { height } = useElementSize(root, undefined, { box: "border-box" });
watch(height, (value) => emit("heightChange", Math.round(value)), { immediate: true });

const { filters, vehicleOptions, activeFilterCount, reset } = useTimelineFilters();
const { summary: dateSummary, isNarrowed: dateIsNarrowed } = useTimelineDateRange();

/**
 * Both triggers name the filter, never the dimension. A button that says
 * "Vehicles" makes you open it to find out what it is doing; one that says
 * "Hilux" has already answered.
 */
const vehicleSummary = computed(() => {
  const ids = filters.value.vehicleIds ?? [];
  if (ids.length === 0) return "All vehicles";
  if (ids.length === 1) {
    return vehicleOptions.value.find((option) => option.id === ids[0])?.label ?? "1 vehicle";
  }
  return `${ids.length} vehicles`;
});

const vehiclesNarrowed = computed(() => (filters.value.vehicleIds?.length ?? 0) > 0);

/** Same box as a type pill, so the bar sits on one line rather than three. */
const trigger = (active: boolean) =>
  cn(
    "inline-flex h-8 max-w-44 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border px-2.5",
    "text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary",
    active
      ? "border-primary text-highlighted font-medium"
      : "border-default text-toned hover:bg-accented hover:text-highlighted",
  );
</script>

<template>
  <div
    ref="root"
    class="bg-default border-muted lg:bg-panel sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b px-(--row-px) py-2 lg:min-h-13"
  >
    <!-- ── Mobile ────────────────────────────────────────────────────────
         The strip scrolls rather than wraps: a wrapping row would change the
         bar's height as you filter, and the bar is what the month bands park
         against. `-my-1 py-1` buys the room a focus ring needs, since
         `overflow-x` forces the other axis to clip too. -->
    <div class="scrollbar-none -my-1 min-w-0 flex-1 overflow-x-auto py-1 lg:hidden">
      <TimelineTypeFilter class="w-max" />
    </div>

    <!-- The drawer's own trigger self-hides at lg. The rule separates a pinned
         action from the strip that runs out underneath it. -->
    <div class="border-muted shrink-0 border-l pl-2 lg:hidden">
      <TimelineFilterDrawer />
    </div>

    <!-- ── Desktop ───────────────────────────────────────────────────────
         One wrapper carries the breakpoint so no child has to resolve `hidden`
         against its own `flex` — two display utilities on one element is a
         coin toss on generation order, not a rule. -->
    <div class="hidden w-full flex-wrap items-center gap-2 lg:flex">
      <TimelineTypeFilter class="flex-wrap" />

      <div class="ml-auto flex items-center gap-2">
        <UPopover :content="{ align: 'end' }">
          <button type="button" :class="trigger(vehiclesNarrowed)">
            <span class="truncate">{{ vehicleSummary }}</span>
            <Icon name="chevronDown" size="sm" class="text-dimmed shrink-0" />
          </button>

          <template #content>
            <div class="w-72 [--row-px:0.75rem] py-1">
              <TimelineVehicleFilter />
            </div>
          </template>
        </UPopover>

        <UPopover :content="{ align: 'end' }">
          <button type="button" :class="trigger(dateIsNarrowed)">
            <Icon name="calendar" size="sm" class="text-dimmed shrink-0" />
            <span class="truncate">{{ dateSummary }}</span>
          </button>

          <template #content>
            <div class="w-fit p-3">
              <TimelineDateFilter />
            </div>
          </template>
        </UPopover>

        <button
          v-if="activeFilterCount > 0"
          type="button"
          class="mono-label hover:text-brand focus-visible:ring-primary shrink-0 cursor-pointer rounded-sm px-1 outline-none focus-visible:ring-2"
          aria-label="Reset active filters"
          @click="reset"
        >
          Reset
        </button>
      </div>
    </div>
  </div>
</template>
