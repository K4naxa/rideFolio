<script setup lang="ts">
/**
 * The date-range panel, shared by the bar's date popover and the drawer.
 *
 * The custom inputs are progressive disclosure, not a mode: the three presets
 * answer almost every question, and the two date fields only appear once you
 * ask something they cannot.
 */
import AppSegmented from "@/components/app/AppSegmented.vue";
import DateInput from "@/components/forms/AppDateInput.vue";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import { useTimelineDateRange } from "../composables/useTimelineDateRange.ts";

const { filters, patch } = useTimelineFilters();
const { activeRange, detail, RANGE_ITEMS } = useTimelineDateRange();
</script>

<template>
  <div class="flex flex-col gap-2.5">
    <AppSegmented v-model="activeRange" :items="RANGE_ITEMS" grow />

    <div v-if="activeRange === 'custom'" class="gaps-sm mt-1 grid grid-cols-2">
      <DateInput
        label="From"
        placeholder="Select a date"
        :model-value="filters.startDate"
        @update:model-value="patch({ startDate: $event })"
      />
      <DateInput
        label="To"
        placeholder="Select a date"
        :model-value="filters.endDate"
        @update:model-value="patch({ endDate: $event })"
      />
    </div>

    <AppMonoLabel>{{ detail }}</AppMonoLabel>
  </div>
</template>
