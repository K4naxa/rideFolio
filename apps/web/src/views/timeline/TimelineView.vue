<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimeline } from "@/lib/queries/timeline/timeline-query.ts";
import type { TimelineItem } from "@repo/validation";
import { computed } from "vue";

import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { Spinner } from "@/components/ui/spinner";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons.ts";
import TimelineRow from "./components/TimelineRow.vue";
import { useTimelineGroups, type TimelineGroup } from "./composables/useTimelineGroups.ts";
import TimelineFilterRail from "@/views/timeline/components/TimelineFilterRail.vue";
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

function groupSummary(group: TimelineGroup) {
  const count = group.items.length;
  const cost = group.cost;
  const entries = `${count} ${count === 1 ? "entry" : "entries"}`;

  return cost == null ? entries : `${entries} · ${cost.toFixed(2)} ${currencySymbol.value}`;
}
</script>

<template>
  <header class="lg:border-b">
    <UContainer class="py-4 space-y-3">
      <div class="flex flex-col lg:flex-row justify-between gap-3">
        <!--        First row ( filter button for mobile )-->
        <div class="flex gap-3 justify-between">
          <div>
            <AppMonoLabel>{{ totalEventCount }} entries</AppMonoLabel>
            <h1 class="leading-tight">Timeline</h1>
          </div>
          <UButton
            size="lg"
            :active="activeFilterCount > 0"
            activeVariant="solid"
            activeColor="primary"
            class="lg:hidden h-fit"
          >
            Filters
            <span v-if="activeFilterCount > 0" class="text-current">
              {{ activeFilterCount }}
            </span></UButton
          >
        </div>

        <UInput
          ref="searchField"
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

  <UContainer class="grid gap-6 grid-cols-1 lg:grid-cols-[minMax(0,1fr)_16rem] relative">
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      leave-active-class="transition-opacity duration-200 ease-in"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
      mode="out-in"
    >
      <!-- ── Loading ──────────────────────────────────────────────── -->
      <div v-if="isLoading" key="loading" class="flex flex-col">
        <Spinner class="mx-auto size-12" />
      </div>

      <!-- ── Empty state ──────────────────────────────────────────── -->
      <div
        v-else-if="allItems.length === 0"
        key="empty"
        class="flex flex-col items-center justify-center py-20 text-center"
      >
        <div class="bg-muted mb-4 rounded-full p-4">
          <Icon name="calendar" class="text-muted-foreground" size="lg" />
        </div>
        <p class="font-medium">No events found</p>
        <p class="text-muted-foreground mt-1 max-w-xs text-sm">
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
      <div v-else key="timeline" class="flex gap-8">
        <div class="min-w-0 flex-1">
          <section
            v-for="group in groups"
            :key="group.key"
            :data-month="group.key"
            class="tl-anchor"
          >
            <!-- The month heading is the ledger's only structural rule: it
                 stays put while its own entries scroll past, so you always know
                 where you are without a date on every row. -->
            <h2
              class="tl-month fade-backdrop lg:bg-background sticky z-10 flex items-baseline gap-3 pt-4 pb-2"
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
          <div class="my-6 flex justify-center">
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
      </div>
    </Transition>

    <TimelineFilterRail />
  </UContainer>
</template>

<style scoped>
/* Where the month heading comes to rest. On mobile that is under the fixed app
   header; from `md` the filter bar is stuck above it instead, and `--tl-bar-h`
   carries its measured height. */
.tl-month {
  top: var(--header-height, 0px);
}

/* A jumped-to month has to clear whatever is stuck above it, or it lands
   underneath the bar it was scrolled to. */
.tl-anchor {
  scroll-margin-top: var(--header-height, 0px);
}
</style>
