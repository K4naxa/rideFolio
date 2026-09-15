<script setup lang="ts">
import { computed, useTemplateRef, watch } from "vue";
import { useElementSize } from "@vueuse/core";
import Icon from "@/components/icons/Icon.vue";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import { useTimelineDateRange } from "../composables/useTimelineDateRange.ts";
import TimelineDateFilter from "./TimelineDateFilter.vue";
import TimelineFilterDrawer from "./TimelineFilterDrawer.vue";
import TimelineTypeFilter from "./TimelineTypeFilter.vue";
import TimelineVehicleFilter from "./TimelineVehicleFilter.vue";

const emit = defineEmits<{ heightChange: [number] }>();

const root = useTemplateRef<HTMLElement>("root");

const { height } = useElementSize(root, undefined, { box: "border-box" });
watch(height, (value) => emit("heightChange", Math.round(value)), { immediate: true });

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
  <div ref="root" class="flex items-center gap-2 px-(--row-px) ml-auto">
    <div class="flex items-center gap-2">
      <UPopover :content="{ align: 'end' }">
        <UButton variant="outline" active-variant="subtle" color="neutral" type="button" :active="vehiclesNarrowed">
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
        <UButton variant="outline" color="neutral" type="button" :active="dateIsNarrowed">
          <Icon name="calendar" size="sm" class="text-dimmed shrink-0" />
          <span class="truncate">{{ dateSummary }}</span>
        </UButton>

        <template #content>
          <div class="w-fit p-3">
            <TimelineDateFilter />
          </div>
        </template>
      </UPopover>

      <button
        v-if="activeFilterCount > 0"
        type="button"
        class="mono-label hover:text-primary focus-visible:ring-primary shrink-0 cursor-pointer rounded-sm px-1 outline-none focus-visible:ring-2"
        aria-label="Reset active filters"
        @click="reset"
      >
        Reset
      </button>
    </div>
  </div>
</template>
