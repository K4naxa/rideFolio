<script setup lang="ts">
/**
 * The mobile face of the filter bar — the same controls, in the same order,
 * rendered as a sheet because a thumb cannot use a popover.
 *
 * Every control here is the component the bar uses, so the two cannot drift.
 * What is left is the sheet itself and the footer, built like the todo filter
 * sheet's: Reset is disabled rather than removed when there is nothing to
 * reset, so the footer never reflows, and the confirming action is a "done"
 * rather than a "submit" — filters apply live, so it only tells you what you
 * are about to see before you close.
 */
import { computed, ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import { useTimelineDateRange } from "../composables/useTimelineDateRange.ts";
import TimelineDateFilter from "./TimelineDateFilter.vue";
import TimelineVehicleFilter from "./TimelineVehicleFilter.vue";

const isOpen = ref(false);

const { filters, activeFilterCount, matchingCount, reset } = useTimelineFilters();
const { isNarrowed: dateIsNarrowed } = useTimelineDateRange();

/**
 * The badge counts only what the row cannot already show — the search box sits
 * beside the button. A date range is one filter however many ends it has.
 */
const hiddenFilterCount = computed(() => (filters.value.vehicleIds?.length ?? 0) + (dateIsNarrowed.value ? 1 : 0));

const showLabel = computed(() => {
  const count = matchingCount.value;
  if (count === undefined) return "Show entries";
  return `Show ${count} ${count === 1 ? "entry" : "entries"}`;
});
</script>

<template>
  <UDrawer v-model:open="isOpen" handle-only title="Filters" :ui="{ body: 'flex flex-col gap-6 overflow-y-auto' }">
    <UChip :show="hiddenFilterCount > 0" :text="hiddenFilterCount" size="3xl" class="shrink-0 lg:hidden">
      <UButton
        color="neutral"
        active-color="primary"
        :active="hiddenFilterCount > 0"
        variant="outline"
        square
        :icon="AppIcons.filter"
        :aria-label="
          hiddenFilterCount > 0 ? `Vehicle and date filters, ${hiddenFilterCount} active` : 'Vehicle and date filters'
        "
      />
    </UChip>

    <template #body>
      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Vehicle</AppMonoLabel>
        <div class="[--row-px:0.25rem]">
          <TimelineVehicleFilter />
        </div>
      </section>

      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Date range</AppMonoLabel>
        <TimelineDateFilter stacked />
      </section>
    </template>

    <template #footer>
      <div class="grid grid-cols-2 gap-2">
        <UButton
          label="Reset"
          variant="subtle"
          color="neutral"
          size="xl"
          class="justify-center"
          :disabled="activeFilterCount === 0"
          @click="reset"
        />
        <UButton
          color="primary"
          variant="solid"
          size="xl"
          :label="showLabel"
          class="justify-center"
          @click="isOpen = false"
        />
      </div>
    </template>
  </UDrawer>
</template>
