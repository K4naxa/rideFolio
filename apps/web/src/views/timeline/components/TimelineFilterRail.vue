<script setup lang="ts">
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters.ts";

const { eventTypes, activeFilterCount, reset, vehicleOptions } = useTimelineFilters();

/**
 * The whole row is the hit area — a bare checkbox is a ~20px target, well under
 * the 44px that a filter you tap repeatedly deserves. The checkbox keeps its own
 * handler (and `@click.stop`) so it stays a real focusable control for keyboard
 * and screen readers, rather than a decoration the row toggles behind its back.
 */
const ROW =
  "flex py-2 items-center gap-3 w-full border-t first:border-t-0 border-muted cursor-pointer select-none hover:text-highlight ";
</script>

<template>
  <!--
    `self-start` is what makes the sticky work: as a grid item the rail would
    otherwise stretch to the row's height — the whole timeline — and a sticky box
    has nowhere to travel inside a box that already spans the entire scroll.

    It comes to rest below the fixed app header, and is capped to the remaining
    viewport so a long vehicle list scrolls inside the rail instead of off it.
  -->
  <aside
    class="[--rail-top:var(--header-height,0px)] hidden lg:block w-full shrink-0 border-l p-4 pr-0 space-y-4 lg:sticky lg:self-start lg:top-(--rail-top) lg:h-[calc(100svh-var(--rail-top))] lg:overflow-y-auto lg:overscroll-contain"
    aria-label="Filter rail"
  >
    <AppSectionHeader class="w-full text-medium">
      Filters

      <template #actions>
        <button
          aria-label="Reset active filters"
          v-if="activeFilterCount > 0"
          class="uppercase mono-label hover:text-primary hover:cursor-pointer"
          @click="reset"
        >
          Reset
        </button>
      </template>
    </AppSectionHeader>

    <section>
      <AppMonoLabel>Activity type</AppMonoLabel>
      <ul class="">
        <li v-for="event in eventTypes" :key="event.id" :class="ROW" @click="event.onSelect()">
          <UCheckbox
            :model-value="event.isActive"
            :aria-label="event.label"
            size="lg"
            @click.stop
            @update:model-value="event.onSelect()"
          />
          <span class="mono-label text-xs text-toned">{{ event.label }}</span>
          <span class="mono-data text-muted text-2xs ml-auto">{{ event.count }}</span>
        </li>
      </ul>
    </section>

    <section>
      <AppMonoLabel>Vehicles</AppMonoLabel>
      <ul class="">
        <li
          v-for="vehicle in vehicleOptions"
          :key="vehicle.id"
          :class="ROW"
          @click="vehicle.onSelect()"
        >
          <UCheckbox
            :model-value="vehicle.isActive"
            :aria-label="vehicle.label"
            size="lg"
            @click.stop
            @update:model-value="vehicle.onSelect()"
          />
          <span class="text-sm text-toned">{{ vehicle.label }}</span>
          <span class="mono-data text-muted text-2xs ml-auto">{{ vehicle.count }}</span>
        </li>
      </ul>
    </section>
  </aside>
</template>

<style scoped></style>
