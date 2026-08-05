<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimeline } from "@/lib/queries/timeline/timeline-query.ts";
import type { TimelineEventType, TimelineItem, TimelineQueryInput } from "@repo/validation";
import { computed, ref, useTemplateRef } from "vue";
import { useElementSize } from "@vueuse/core";

import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import ScrollableNav from "@/components/ui/ScrollableNav.vue";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { Spinner } from "@/components/ui/spinner";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons.ts";
import TimelineRow from "./components/TimelineRow.vue";
import { useTimelineGroups, type TimelineGroup } from "./composables/useTimelineGroups.ts";
import { useSearch } from "@/lib/composables/useSearch.ts";
import { getClientTimeZone } from "@/lib/utils/date.ts";

// ─── Filters state ──────────────────────────────────────────────────────────

const filters = ref<TimelineQueryInput>({
  vehicleIds: [],
  eventTypes: [],
  startDate: null,
  endDate: null,
  search: undefined,
  timeZone: getClientTimeZone(),
});

const { searchInput } = useSearch<TimelineQueryInput>(filters);

// ─── Query ───────────────────────────────────────────────────────────────────

const { currencySymbol } = useUserPreferences();
const { getVehicleName } = useVehicleLookup();
const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useTimeline(filters);

const allItems = computed<TimelineItem[]>(() => data.value?.pages.flatMap((p) => p.items) ?? []);

// ─── Grouping ────────────────────────────────────────────────────────────────

const groups = useTimelineGroups(allItems, () => filters.value.timeZone);

// Resolved once for the whole list — `useVehicleLookup` can't be called per row.
const vehicleNameFor = (item: TimelineItem) => getVehicleName(item.data.vehicleId);

function groupSummary(group: TimelineGroup) {
  const count = group.items.length;
  const cost = group.cost;
  const entries = `${count} ${count === 1 ? "entry" : "entries"}`;

  return cost == null ? entries : `${entries} · ${cost.toFixed(2)} ${currencySymbol.value}`;
}

// The month headings stick, and on desktop they have to clear the filter bar
// that is already stuck to the top. Measuring it keeps the two in step when
// the chip row wraps — the same approach AuthLayout uses for its own bars.
const filterBar = useTemplateRef<HTMLElement>("filterBar");
const { height: filterBarHeight } = useElementSize(filterBar);

// ─── Event type chips ────────────────────────────────────────────────────────

const typeFilters = [
  { type: "refill" as TimelineEventType, label: "Refills", icon: "refill" as const },
  { type: "maintenance" as TimelineEventType, label: "Maintenances", icon: "maintenance" as const },
  { type: "todo" as TimelineEventType, label: "Completed Tasks", icon: "circleCheck" as const },
] as const;

const allTypesActive = computed(
  () => !filters.value.eventTypes || filters.value.eventTypes.length === 0,
);

const isTypeActive = (type: TimelineEventType) =>
  !allTypesActive.value && (filters.value.eventTypes ?? []).includes(type);

const toggleEventType = (type: TimelineEventType) => {
  const current = filters.value.eventTypes ?? [];
  filters.value = {
    ...filters.value,
    eventTypes: current.includes(type) ? current.filter((t) => t !== type) : [...current, type],
  };
};

const setAllTypes = () => {
  filters.value = { ...filters.value, eventTypes: [] };
};

// ─── Advanced filter sheet ───────────────────────────────────────────────────

const advancedFilterCount = computed(() => {
  let c = 0;
  if (filters.value.vehicleIds) c++;
  if (filters.value.startDate) c++;
  if (filters.value.endDate) c++;
  return c;
});

const clearAllFilters = () => {
  searchInput.value = "";
  filters.value = {
    vehicleIds: [],
    eventTypes: [],
    startDate: null,
    endDate: null,
    search: undefined,
    timeZone: getClientTimeZone(),
  };
};

const activeFilterCount = computed(
  () =>
    advancedFilterCount.value +
    (filters.value.eventTypes?.length ?? 0) +
    (filters.value.search ? 1 : 0),
);

const isMobile = useIsMobile();
</script>

<template>
  <UContainer class="timeline pt-4 pb-8 sm:pt-6" :style="{ '--tl-bar-h': `${filterBarHeight}px` }">
    <header class="mb-4 items-end justify-between gap-6 md:flex">
      <h1>Timeline</h1>

      <UInput
        ref="searchField"
        v-model="searchInput"
        class="w-full lg:w-80"
        :leading-icon="AppIcons.search"
        placeholder="Search titles, notes, providers…"
        aria-label="Search the timeline"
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
    </header>

    <!-- ── Type filter chips + advanced filters ──────────────── -->
    <div
      ref="filterBar"
      class="bg-background top-0 z-20 mb-2 flex w-full items-center gap-4 pb-2 md:sticky"
    >
      <ScrollableNav class="scrollbar-none flex justify-between gap-2">
        <UButton
          class="shrink-0 rounded-full"
          variant="outline"
          color="neutral"
          activeVariant="solid"
          activeColor="primary"
          :active="allTypesActive"
          @click="setAllTypes"
          label="All"
        />

        <UButton
          v-for="tf in typeFilters"
          :key="tf.type"
          class="shrink-0 rounded-full"
          variant="outline"
          color="neutral"
          activeColor="primary"
          activeVariant="solid"
          :active="isTypeActive(tf.type)"
          @click="toggleEventType(tf.type)"
        >
          <Icon :name="tf.icon" size="sm" />
          {{ tf.label }}
        </UButton>
      </ScrollableNav>

      <div v-if="!isMobile" class="ml-auto flex items-center gap-2">
        <UButton
          v-if="activeFilterCount > 0"
          variant="ghost"
          color="neutral"
          size="sm"
          :leading-icon="AppIcons.close"
          label="Clear"
          @click="clearAllFilters"
        />
      </div>
    </div>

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
          @click="clearAllFilters"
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
              class="tl-month fade-backdrop lg:fade-backdrop-none lg:bg-background sticky z-10 flex items-baseline gap-3 pt-4 pb-2"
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
          <div class="mt-6 flex justify-center">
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
