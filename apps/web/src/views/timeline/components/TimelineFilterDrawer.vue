<script setup lang="ts">
/**
 * The mobile half of the filtering story — everything the desktop rail offers,
 * in a sheet, plus the date range the rail does not carry yet.
 *
 * Filters apply live rather than through a draft: the rail and the drawer share
 * one module-scoped filter state, so the same tap does the same thing on both
 * sides, and the per-option counts stay honest because they come from the same
 * facets query the list is already running. The footer button is a "done", not
 * a "submit" — it only tells you what you are about to see before you close.
 */
import { computed, ref } from "vue";
import AppSegmented, { type SegmentedItem } from "@/components/app/AppSegmented.vue";
import DateInput from "@/components/forms/DateInput.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters.ts";
import { formatDate } from "@/lib/utils/date.ts";
import { cn } from "@/lib/utils.ts";

const isOpen = ref(false);

const { filters, patch, eventTypes, vehicleOptions, activeFilterCount, matchingCount, reset } =
  useTimelineFilters();

const { data: vehicles } = useVehicles();

/** The avatar is the one thing `vehicleOptions` cannot carry — look it up. */
const vehicleById = computed(() => new Map((vehicles.value ?? []).map((v) => [v.id, v])));

// ─── Date range ──────────────────────────────────────────────────────────────

type RangeId = "30d" | "year" | "all" | "custom";

function startOfDaysAgo(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

const PRESETS: { id: Exclude<RangeId, "custom">; label: string; start: () => Date | null }[] = [
  { id: "30d", label: "30 days", start: () => startOfDaysAgo(30) },
  { id: "year", label: "This year", start: () => new Date(new Date().getFullYear(), 0, 1) },
  { id: "all", label: "All time", start: () => null },
];

const RANGE_ITEMS: SegmentedItem<RangeId>[] = [
  ...PRESETS.map(({ id, label }) => ({ value: id, label })),
  { value: "custom", label: "Custom" },
];

/**
 * Custom is whatever the presets cannot describe — including any end date. It
 * is also sticky once chosen, so the inputs do not vanish under you the moment
 * a hand-picked start happens to land on midnight of a preset boundary.
 */
const stickyCustom = ref(false);

const activeRange = computed<RangeId>({
  get() {
    if (stickyCustom.value) return "custom";
    const { startDate, endDate } = filters.value;
    if (endDate) return "custom";
    if (!startDate) return "all";

    const start = new Date(startDate).getTime();
    const preset = PRESETS.find((p) => p.start()?.getTime() === start);
    return preset ? preset.id : "custom";
  },
  set(id) {
    stickyCustom.value = id === "custom";
    if (id === "custom") return;

    const preset = PRESETS.find((p) => p.id === id);
    patch({ startDate: preset?.start() ?? null, endDate: null });
  },
});

const rangeSummary = computed(() => {
  const { startDate, endDate } = filters.value;
  if (!startDate && !endDate) return "All time";
  return [startDate, endDate].map((d) => (d ? formatDate(d) : "…")).join(" — ");
});

// ─── Actions ─────────────────────────────────────────────────────────────────

function handleReset() {
  stickyCustom.value = false;
  reset();
}

const showLabel = computed(() => {
  const count = matchingCount.value;
  if (count === undefined) return "Show entries";
  return `Show ${count} ${count === 1 ? "entry" : "entries"}`;
});

/**
 * `min-h-10` rather than the label's natural ~30px: this is a control you tap
 * repeatedly with a thumb, and 10px mono gives it almost no height of its own.
 */
const pillClass = (active: boolean) =>
  cn(
    "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5",
    "font-mono text-2xs leading-none font-medium tracking-widest uppercase",
    "focus-visible:ring-primary transition-colors outline-none focus-visible:ring-2",
    active ? "bg-primary text-inverted" : "bg-elevated text-toned hover:bg-accented",
  );
</script>

<template>
  <UDrawer
    v-model:open="isOpen"
    handleOnly
    title="Filters"
    :ui="{ body: 'flex flex-col gap-6 overflow-y-auto' }"
  >
    <UButton
      size="lg"
      :active="activeFilterCount > 0"
      activeVariant="solid"
      activeColor="primary"
      class="h-fit lg:hidden"
    >
      Filters
      <span v-if="activeFilterCount > 0" class="text-current">{{ activeFilterCount }}</span>
    </UButton>

    <template #actions>
      <UButton
        v-if="activeFilterCount > 0"
        variant="link"
        color="neutral"
        size="sm"
        label="Reset"
        aria-label="Reset active filters"
        @click="handleReset"
      />
    </template>

    <template #body>
      <!-- ── Activity type ─────────────────────────────────────────── -->
      <!-- Multi-select, so these are toggles rather than a segmented control:
           "All" is the zero-selection state, not a fourth type. -->
      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Activity type</AppMonoLabel>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="event in eventTypes"
            :key="event.id"
            type="button"
            :class="pillClass(event.isActive)"
            :aria-pressed="event.isActive"
            @click="event.onSelect()"
          >
            {{ event.label }}
            <span v-if="event.count !== undefined" class="opacity-60">· {{ event.count }}</span>
          </button>
        </div>
      </section>

      <!-- ── Vehicle ───────────────────────────────────────────────── -->
      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Vehicle</AppMonoLabel>
        <ul class="flex flex-col">
          <li
            v-for="vehicle in vehicleOptions"
            :key="vehicle.id"
            class="row-divider-inset hover:bg-muted flex cursor-pointer items-center gap-3 rounded px-1 py-3 transition-colors select-none"
            @click="vehicle.onSelect()"
          >
            <VehicleAvatar
              v-if="vehicleById.get(vehicle.id)"
              :image="vehicleById.get(vehicle.id)!.image"
              :type="vehicleById.get(vehicle.id)!.type.code"
              class="aspect-3/2 h-8 w-fit shrink-0 rounded"
            />
            <span v-else class="hatch-surface size-8 shrink-0 rounded" aria-hidden="true" />

            <span class="text-toned min-w-0 flex-1 truncate text-sm">{{ vehicle.label }}</span>
            <AppMonoLabel v-if="vehicle.count !== undefined">{{ vehicle.count }}</AppMonoLabel>

            <UCheckbox
              :model-value="vehicle.isActive"
              :aria-label="vehicle.label"
              size="lg"
              @click.stop
              @update:model-value="vehicle.onSelect()"
            />
          </li>
        </ul>
      </section>

      <!-- ── Date range ────────────────────────────────────────────── -->
      <section class="flex flex-col gap-2.5">
        <AppMonoLabel>Date range</AppMonoLabel>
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

        <AppMonoLabel>{{ rangeSummary }}</AppMonoLabel>
      </section>
    </template>

    <template #footer>
      <UButton size="xl" block :label="showLabel" class="justify-center" @click="isOpen = false" />
    </template>
  </UDrawer>
</template>
