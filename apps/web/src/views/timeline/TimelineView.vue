<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import type { TimelineItem } from "@repo/validation";

import { Spinner } from "@/components/ui/spinner";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { vehicleFilterSummary } from "@/lib/composables/useVehicleFilter";
import AppPageHeader from "@/components/app/AppPageHeader.vue";
import AppToolbar from "@/components/app/toolbar/AppToolbar.vue";
import AppToolbarFilter from "@/components/app/toolbar/AppToolbarFilter.vue";
import AppDateRangeFilter from "@/components/app/toolbar/AppDateRangeFilter.vue";
import { useDateRangeFilter, type DateRangeValue } from "@/components/app/toolbar/useDateRangeFilter";
import VehicleFilterList from "@/components/vehicles/VehicleFilterList.vue";
import TimelineMonthList from "@/features/timeline/components/TimelineMonthList.vue";
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters";
import { computed, onBeforeUnmount, useTemplateRef, watchEffect } from "vue";
import { useElementSize } from "@vueuse/core";

// ─── Query ───────────────────────────────────────────────────────────────────

const { getVehicleName } = useVehicleLookup();
const { filters, patch, vehicleOptions, activeFilterCount, reset, searchInput, filteredItems, matchingCount } =
  useTimelineFilters();

// The list itself comes back through `useTimelineFilters` — one query, filtered
// on device — so this is only here for the first-paint spinner. vue-query hands
// both callers the same cache entry.
const { isLoading } = useTimeline();

// ─── Filters ─────────────────────────────────────────────────────────────────

const dateRange = computed<DateRangeValue>({
  get: () => ({ startDate: filters.value.startDate, endDate: filters.value.endDate }),
  set: (next) => patch(next),
});
const { summary: dateSummary, isNarrowed: dateIsNarrowed } = useDateRangeFilter(dateRange, (next) => patch(next));

const vehicleIds = computed(() => filters.value.vehicleIds ?? []);
const vehicleSummary = computed(() =>
  vehicleFilterSummary(vehicleIds.value, (id) => vehicleOptions.value.find((o) => o.id === id)?.label),
);

/** The toolbar's count leaves search out — it has its own box. A date range is one filter. */
const toolbarActiveCount = computed(
  () => vehicleIds.value.length + (filters.value.eventTypes?.length ?? 0) + (dateIsNarrowed.value ? 1 : 0),
);

// ─── Sticky toolbar ──────────────────────────────────────────────────────────

// The toolbar's height, so month headers pin underneath it. Published on the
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
  <UContainer class="pt-4 pb-3 sm:pt-6">
    <AppPageHeader title="Timeline" description="View your garages' full activity history" />
  </UContainer>

  <UContainer class="pb-6">
    <div ref="bar" class="sticky surface-1 top-(--sticky-top) z-20 -mx-4 px-4 py-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <AppToolbar
        v-model:search="searchInput"
        search-label="Search the timeline"
        search-placeholder="Search titles, notes, providers…"
        :active-count="toolbarActiveCount"
        :result-count="matchingCount"
        :result-noun="{ one: 'entry', other: 'entries' }"
        @reset="reset"
      >
        <template #filters>
          <AppToolbarFilter label="Vehicle" :summary="vehicleSummary" :active="vehicleIds.length > 0" width="w-52">
            <VehicleFilterList :options="vehicleOptions" />
          </AppToolbarFilter>

          <AppToolbarFilter label="Date" icon="calendar" :summary="dateSummary" :active="dateIsNarrowed" panel-class="">
            <AppDateRangeFilter v-model="dateRange" />
          </AppToolbarFilter>
        </template>
      </AppToolbar>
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
