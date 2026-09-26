<script setup lang="ts">
/**
 * The mobile face of the filter bar — the same three controls, in the same
 * order, rendered as a sheet because a thumb cannot use a popover.
 *
 * Every control here is the component the bar uses, so the two cannot drift:
 * type pills, the vehicle list, the date panel. What is left is the sheet
 * itself and the footer, which is a "done" rather than a "submit" — filters
 * apply live off one module-scoped state, so it only tells you what you are
 * about to see before you close.
 */
import { computed, ref } from "vue";
import Icon from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import TimelineDateFilter from "./TimelineDateFilter.vue";
import TimelineTypeFilter from "./TimelineTypeFilter.vue";
import TimelineVehicleFilter from "./TimelineVehicleFilter.vue";

const isOpen = ref(false);

const { filters, activeFilterCount, matchingCount, reset } = useTimelineFilters();

/**
 * The trigger counts only what the bar cannot already show — vehicles and
 * dates. Activity types live in the strip beside it, so counting those here
 * would badge the button with a number the user is already looking at.
 */
const hiddenFilterCount = computed(() => {
  const { vehicleIds, startDate, endDate } = filters.value;
  return (vehicleIds?.length ?? 0) + (startDate ? 1 : 0) + (endDate ? 1 : 0);
});

/** The same box as the bar's desktop popover triggers, at a thumb's height. */
const triggerClass = computed(() =>
  cn(
    "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border px-2.5",
    "focus-visible:ring-primary transition-colors outline-none focus-visible:ring-2 lg:hidden",
    hiddenFilterCount.value > 0
      ? "bg-primary border-primary text-inverted"
      : "border-default text-toned hover:bg-accented hover:text-highlighted",
  ),
);

const showLabel = computed(() => {
  const count = matchingCount.value;
  if (count === undefined) return "Show entries";
  return `Show ${count} ${count === 1 ? "entry" : "entries"}`;
});
</script>

<template>
  <UDrawer
    v-model:open="isOpen"
    handleOnly
    title="Filters"
    :ui="{ body: 'flex flex-col gap-6 overflow-y-auto' }"
  >
    <button
      type="button"
      :class="triggerClass"
      :aria-label="
        hiddenFilterCount > 0
          ? `Vehicle and date filters, ${hiddenFilterCount} active`
          : 'Vehicle and date filters'
      "
    >
      <Icon name="filter" size="sm" />
      <span v-if="hiddenFilterCount > 0" class="mono-data text-[13px] leading-none">
        {{ hiddenFilterCount }}
      </span>
    </button>

    <template #actions>
      <UButton
        v-if="activeFilterCount > 0"
        variant="link"
        color="neutral"
        size="sm"
        label="Reset"
        aria-label="Reset active filters"
        @click="reset"
      />
    </template>

    <template #body>
      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Activity type</AppMonoLabel>
        <TimelineTypeFilter class="flex-wrap" />
      </section>

      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Vehicle</AppMonoLabel>
        <div class="[--row-px:0.25rem]">
          <TimelineVehicleFilter />
        </div>
      </section>

      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Date range</AppMonoLabel>
        <TimelineDateFilter />
      </section>
    </template>

    <template #footer>
      <UButton size="xl" block :label="showLabel" class="justify-center" @click="isOpen = false" />
    </template>
  </UDrawer>
</template>
