<script setup lang="ts">
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";

const { eventTypes } = useTimelineFilters();
</script>

<template>
  <div class="flex items-center gap-2">
    <UButton
      v-for="event in eventTypes"
      :key="event.id"
      variant="outline"
      :active="event.isActive"
      type="button"
      :aria-pressed="event.isActive"
      @click="event.onSelect()"
      :label="event.label"
      active-variant="outline"
      class="items-center rounded-full"
      active-color="primary"
    >
      <template #trailing>
        <span v-if="event.count !== undefined" class="tabular-nums text-xs opacity-60">
          {{ event.count }}
        </span>
      </template>
    </UButton>
  </div>
</template>
