<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import type { TimelineItem } from "@repo/validation";

import { Spinner } from "@/components/ui/spinner";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons";
import TimelineRow from "./components/TimelineRow.vue";
import TimelineFilterBar from "@/views/timeline/components/TimelineFilterBar.vue";
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters";

// ─── Query ───────────────────────────────────────────────────────────────────

const { getVehicleName } = useVehicleLookup();
const { activeFilterCount, reset, searchInput, filteredItems, matchingCount } =
  useTimelineFilters();

// The list itself comes back through `useTimelineFilters` — one query, filtered
// on device — so this is only here for the first-paint spinner. vue-query hands
// both callers the same cache entry.
const { isLoading } = useTimeline();

// ─── Grouping ────────────────────────────────────────────────────────────────

// Resolved once for the whole list — `useVehicleLookup` can't be called per row.
const vehicleNameFor = (item: TimelineItem) => getVehicleName(item.vehicleId);
</script>

<template>
  <header>
    <UContainer class="py-4">
      <!--
        Identity scrolls away, controls stay: the title block lives here and the
        filters live in the sticky bar inside the card. Search stays with the
        title because it is typed once and then read against, unlike the filters
        you toggle while scanning.
      -->
      <div class="flex flex-col gap-4">
        <div>
          <!-- Counts what is in the list below, so it tracks the filters. The
               dash holds the line's height while the list is still loading. -->
          <AppMonoLabel>{{ matchingCount ?? "—" }} entries</AppMonoLabel>
          <h1 class="leading-tight">Timeline</h1>
          <span class="text-muted text-sm">
            A chronological record of your activity, including refills, maintenance, and other
            events.
          </span>
        </div>

        <div class="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
          <UInput
            v-model="searchInput"
            class="w-full lg:w-96"
            :leading-icon="AppIcons.search"
            placeholder="Search titles, notes, providers…"
            aria-label="Search the timeline"
            size="lg"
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
    </UContainer>
  </header>

  <UContainer class="pb-6">
    <div
      class="-mx-4 lg:bg-elevated [--filter-bar-h:3.5rem] [--row-px:1rem] sm:-mx-6 sm:[--row-px:1.5rem] lg:mx-0 lg:rounded-xl lg:border border-default lg:overflow-clip lg:[--filter-bar-h:3.25rem] lg:[--row-px:1rem]"
    >
      <Transition
        enter-active-class="transition-opacity duration-200 ease-out"
        leave-active-class="transition-opacity duration-200 ease-in"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
        mode="out-in"
      >
        <!-- ── Loading ──────────────────────────────────────────────── -->
        <div v-if="isLoading" key="loading" class="flex flex-col py-20">
          <Spinner class="mx-auto size-12" />
        </div>

        <!-- ── Empty state ──────────────────────────────────────────── -->
        <div
          v-else-if="filteredItems.length === 0"
          key="empty"
          class="flex flex-col items-center justify-center py-20 text-center"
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
        <div v-else key="timeline">
          <!-- The table's contract with its rows. Column widths mirror
               TimelineRow's — the two have to move together. Decorative:
               every row already spells its own values out for screen readers. -->
          <div
            class="bg-muted sticky top-0 z-10 hidden items-baseline border-default border-b gap-4 px-(--row-px) py-3 lg:flex"
            aria-hidden="true"
          >
            <span class="mono-label w-18 shrink-0">Date</span>
            <span class="mono-label w-24 shrink-0">Type</span>
            <span class="mono-label flex-1">Activity</span>
            <span class="mono-label w-24 shrink-0 text-right">Rate</span>
            <span class="mono-label w-20 shrink-0 text-right">Cost</span>
          </div>

          <ul>
            <TimelineRow
              v-for="item in filteredItems"
              :key="item.id"
              :item="item"
              :vehicle-name="vehicleNameFor(item)"
            />
          </ul>
        </div>
      </Transition>
    </div>
  </UContainer>
</template>
