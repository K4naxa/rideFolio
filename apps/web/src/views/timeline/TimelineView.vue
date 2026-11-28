<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import type { TimelineItem } from "@repo/validation";

import { Spinner } from "@/components/ui/spinner";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons";
import TimelineMonthList from "@/features/timeline/components/TimelineMonthList.vue";
import TimelineFilterBar from "@/views/timeline/components/TimelineFilterBar.vue";
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters";
import { onBeforeUnmount, useTemplateRef, watchEffect } from "vue";
import { useElementSize } from "@vueuse/core";

// ─── Query ───────────────────────────────────────────────────────────────────

const { getVehicleName } = useVehicleLookup();
const { activeFilterCount, reset, searchInput, filteredItems } = useTimelineFilters();

// The list itself comes back through `useTimelineFilters` — one query, filtered
// on device — so this is only here for the first-paint spinner. vue-query hands
// both callers the same cache entry.
const { isLoading } = useTimeline();

// The filter bar's height, so month headers pin underneath it. Published on the
// root rather than this container: the month list's scroll-padding rule sits on
// the scroller (an ancestor) and has to read it too.
const bar = useTemplateRef<HTMLElement>("bar");
const { height: barHeight } = useElementSize(bar, undefined, { box: "border-box" });
watchEffect(() => document.documentElement.style.setProperty("--filter-bar-h", `${barHeight.value}px`));
onBeforeUnmount(() => document.documentElement.style.removeProperty("--filter-bar-h"));

// Resolved once for the whole list — `useVehicleLookup` can't be called per row.
const vehicleNameFor = (item: TimelineItem) => getVehicleName(item.vehicleId);
</script>

<template>
  <header>
    <UContainer class="pt-4">
      <h1 class="leading-tight">Timeline</h1>
      <span class="text-muted"> View your garages' full activity history </span>
    </UContainer>
  </header>

  <UContainer class="pb-6">
    <div ref="bar" class="sticky surface-1 top-(--sticky-top) z-20 -mx-4 px-2 py-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <div class="flex gap-2 lg:items-center lg:gap-4">
        <UInput
          v-model="searchInput"
          class="w-full lg:w-96"
          :leading-icon="AppIcons.search"
          placeholder="Search titles, notes, providers…"
          aria-label="Search the timeline"
          size="md"
        >
          <template #trailing>
            <UButton
              v-if="searchInput"
              variant="link"
              color="neutral"
              size="xs"
              :icon="AppIcons.close"
              aria-label="Clear search"
              @click="searchInput = ''"
            />
          </template>
        </UInput>

        <TimelineFilterBar />
      </div>
    </div>

    <div class="pt-2">
      <Transition
        enter-active-class="transition-opacity duration-200 ease-out"
        leave-active-class="transition-opacity duration-200 ease-in"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
        mode="out-in"
      >
        <!-- ── Loading ──────────────────────────────────────────────── -->
        <div v-if="isLoading" key="loading" class="surface-2 border-default flex flex-col rounded-xl border py-20">
          <Spinner class="mx-auto size-12" />
        </div>

        <!-- ── Empty state ──────────────────────────────────────────── -->
        <div
          v-else-if="filteredItems.length === 0"
          key="empty"
          class="surface-2 border-default flex flex-col items-center justify-center rounded-xl border py-20 text-center"
        >
          <div class="bg-muted mb-4 rounded-full p-4">
            <Icon name="calendar" class="text-muted" size="lg" />
          </div>
          <p class="font-medium">No events found</p>
          <p class="text-muted mt-1 max-w-xs text-sm">
            Try adjusting your filters or check back once you've logged some activity.
          </p>
          <UButton
            v-if="activeFilterCount > 0"
            variant="outline"
            color="neutral"
            class="mt-5"
            label="Clear filters"
            @click="reset"
          />
        </div>

        <!-- ── Timeline ─────────────────────────────────────────────── -->
        <TimelineMonthList v-else key="timeline" :items="filteredItems" :vehicle-name-for="vehicleNameFor" />
      </Transition>
    </div>
  </UContainer>
</template>
