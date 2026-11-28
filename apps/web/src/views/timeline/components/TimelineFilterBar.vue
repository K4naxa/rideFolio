<script setup lang="ts">
import { computed } from "vue";
import Icon from "@/components/icons/Icon.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import { useTimelineDateRange } from "../composables/useTimelineDateRange.ts";
import TimelineDateFilter from "./TimelineDateFilter.vue";
import TimelineFilterDrawer from "./TimelineFilterDrawer.vue";
import TimelineVehicleFilter from "./TimelineVehicleFilter.vue";

const { filters, vehicleOptions, activeFilterCount, reset } = useTimelineFilters();
const { summary: dateSummary, isNarrowed: dateIsNarrowed } = useTimelineDateRange();

const vehicleSummary = computed(() => {
  const ids = filters.value.vehicleIds ?? [];
  if (ids.length === 0) return "All vehicles";
  if (ids.length === 1) {
    return vehicleOptions.value.find((option) => option.id === ids[0])?.label ?? "1 vehicle";
  }
  return `${ids.length} vehicles`;
});

const vehiclesNarrowed = computed(() => (filters.value.vehicleIds?.length ?? 0) > 0);
</script>

<template>
  <!--
    Desktop: the group is pinned to the right edge, so Reset enters on its
    leading side — into empty space — and the triggers never move. Their widths
    are fixed for the same reason: a label going from "All time" to "Last 30
    days" must not shove its neighbour sideways.
  -->
  <div class="ml-auto hidden items-center gap-2 lg:flex">
    <Transition
      enter-active-class="transition-opacity duration-150 ease-out"
      leave-active-class="transition-opacity duration-150 ease-in"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <UButton
        v-if="activeFilterCount > 0"
        variant="ghost"
        color="neutral"
        :icon="AppIcons.close"
        label="Reset"
        aria-label="Reset active filters"
        @click="reset"
      />
    </Transition>

    <UPopover :content="{ align: 'end' }">
      <UButton
        variant="outline"
        active-variant="subtle"
        color="neutral"
        type="button"
        :active="vehiclesNarrowed"
        class="w-52 justify-between"
      >
        <span class="truncate">{{ vehicleSummary }}</span>
        <Icon name="chevronDown" size="sm" class="text-dimmed shrink-0" />
      </UButton>

      <template #content>
        <div class="w-72 [--row-px:0.75rem] py-1">
          <TimelineVehicleFilter />
        </div>
      </template>
    </UPopover>

    <UPopover :content="{ align: 'end' }">
      <UButton
        variant="outline"
        active-variant="subtle"
        color="neutral"
        type="button"
        :active="dateIsNarrowed"
        class="min-w-44"
      >
        <Icon name="calendar" size="sm" class="text-dimmed shrink-0" />
        <span class="truncate">{{ dateSummary }}</span>
        <Icon name="chevronDown" size="sm" class="text-dimmed ml-auto shrink-0" />
      </UButton>

      <template #content>
        <TimelineDateFilter />
      </template>
    </UPopover>
  </div>

  <!-- Phone and tablet: one button, the controls in a sheet. -->
  <TimelineFilterDrawer />
</template>
