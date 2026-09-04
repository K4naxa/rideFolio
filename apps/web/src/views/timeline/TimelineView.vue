<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimeline } from "@/lib/queries/timeline/timeline-query.ts";
import type { TimelineItem } from "@repo/validation";
import { computed, ref } from "vue";

import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { Spinner } from "@/components/ui/spinner";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons.ts";
import TimelineRow from "./components/TimelineRow.vue";
import { useTimelineGroups, type TimelineGroup } from "./composables/useTimelineGroups.ts";
import TimelineFilterBar from "@/views/timeline/components/TimelineFilterBar.vue";
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters.ts";

// ─── Query ───────────────────────────────────────────────────────────────────

const { currencySymbol } = useUserPreferences();
const { getVehicleName } = useVehicleLookup();
const { activeFilterCount, reset, queryInput, searchInput, totalEventCount } = useTimelineFilters();
const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useTimeline(queryInput);

const allItems = computed<TimelineItem[]>(() => data.value?.pages.flatMap((p) => p.items) ?? []);

// ─── Grouping ────────────────────────────────────────────────────────────────

const groups = useTimelineGroups(allItems, () => queryInput.value.timeZone);

// Resolved once for the whole list — `useVehicleLookup` can't be called per row.
const vehicleNameFor = (item: TimelineItem) => getVehicleName(item.data.vehicleId);

/**
 * The bar reports its own height, which the card republishes as
 * `--filter-bar-h` for the month bands to rest on. The class below carries a
 * static fallback for the first paint, before anything has been measured.
 */
const filterBarHeight = ref(0);

function groupSummary(group: TimelineGroup) {
  const count = group.items.length;
  const cost = group.cost;
  const entries = `${count} ${count === 1 ? "entry" : "entries"}`;

  return cost == null ? entries : `${entries} · ${cost.toFixed(2)} ${currencySymbol.value}`;
}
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
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <AppMonoLabel>{{ totalEventCount }} entries</AppMonoLabel>
          <h1 class="leading-tight">Timeline</h1>
        </div>

        <UInput
          v-model="searchInput"
          class="w-full lg:w-80"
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
      </div>
    </UContainer>
  </header>

  <UContainer>
    <!--
      Desktop puts the ledger in a card; mobile bleeds it to both screen edges
      and lets the page be the surface, since a container inside a container is
      what made the list read as boxed-in on a phone.

      `--row-px` is the single source of truth for the horizontal rhythm — the
      filter bar, the month bands and every row in TimelineRow read it, so the
      columns line up on whichever surface they land.

      `--filter-bar-h` is the second: the bar measures itself and reports its
      height here, so the month bands can offset their sticky top by exactly it
      and come to rest underneath the bar instead of behind it. It lives on the
      card because that is the nearest thing that owns both — the way
      VehicleLayout publishes its nav height for the pages under it. The class
      below is only the pre-measurement fallback; the style wins once the bar
      has reported.

      Clipped with `overflow-clip`, which is the only one of the three that does
      the right thing here. `overflow-hidden` would turn the card into a scroll
      container and both sticky tiers would have nowhere to travel; `clip-path`
      clips at the border-box, so the filter bar's opaque background painted
      over the border at the top two corners. `clip` clips at the padding box —
      inside the border, curved by its inner radius — and does not create a
      scroll container, the same reason main.css reaches for it on the
      navigation panes.
    -->
    <div
      class="-mx-4 [--filter-bar-h:3.5rem] [--row-px:1rem] sm:-mx-6 sm:[--row-px:1.5rem] lg:bg-panel lg:mx-0 lg:rounded-xl lg:border lg:overflow-clip lg:[--filter-bar-h:3.25rem] lg:[--row-px:1rem]"
      :style="filterBarHeight ? { '--filter-bar-h': `${filterBarHeight}px` } : undefined"
    >
      <TimelineFilterBar @height-change="filterBarHeight = $event" />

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
          v-else-if="allItems.length === 0"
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
            class="border-muted hidden items-baseline gap-4 border-b px-(--row-px) py-3 lg:flex"
            aria-hidden="true"
          >
            <span class="mono-label w-18 shrink-0">Date</span>
            <span class="mono-label w-24 shrink-0">Type</span>
            <span class="mono-label flex-1">Activity</span>
            <span class="mono-label w-24 shrink-0 text-right">Rate</span>
            <span class="mono-label w-20 shrink-0 text-right">Cost</span>
          </div>

          <section v-for="(group, index) in groups" :key="group.key" :data-month="group.key">
            <!-- The month band is the ledger's second structural rule: it stays
                 put while its own entries scroll past, so you always know where
                 you are without a date on every row. It parks under the filter
                 bar rather than at the viewport edge — two tiers of one
                 document, not two things competing for the same line. On
                 desktop the column header above already draws the first line,
                 so the band drops its own top hairline there. -->
            <h2
              class="bg-muted border-muted sticky top-(--filter-bar-h) z-10 flex items-baseline gap-3 border-y px-(--row-px) py-2.5"
              :class="{ 'lg:border-t-0': index === 0 }"
            >
              <AppMonoLabel size="sm" tone="primary">{{ group.label }}</AppMonoLabel>
              <span class="bg-border h-px flex-1" aria-hidden="true" />
              <AppMonoLabel v-if="groupSummary(group)">{{ groupSummary(group) }}</AppMonoLabel>
            </h2>

            <ul>
              <TimelineRow
                v-for="item in group.items"
                :key="`${item.data.id}`"
                :item="item"
                :vehicle-name="vehicleNameFor(item)"
              />
            </ul>
          </section>

          <!-- Load more / End indicator -->
          <div class="border-muted flex justify-center border-t py-6">
            <UButton
              v-if="hasNextPage"
              variant="outline"
              color="neutral"
              :loading="isFetchingNextPage"
              :label="isFetchingNextPage ? 'Loading…' : 'Load older'"
              @click="fetchNextPage()"
            />
            <AppMonoLabel v-else>All events loaded</AppMonoLabel>
          </div>
        </div>
      </Transition>
    </div>
  </UContainer>
</template>
