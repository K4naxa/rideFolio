<script setup lang="ts">
import { useVehicleDetails } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { FUEL_TYPES, type FuelTypeCode, type Measurement, type TimelineEventType } from "@repo/validation";
import { computed, ref } from "vue";
import { useClipboard } from "@vueuse/core";
import { useRouter, type RouteLocationRaw } from "vue-router";
import { useModalStore } from "@/stores/modal.ts";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useVehicleOwnership } from "@/lib/composables/useVehicleOwnership";
import { useTimelineFilters } from "@/views/timeline/composables/useTimelineFilters.ts";
import type { IconProps } from "@/components/icons/Icon.vue";
import { formatNumber } from "@/lib/utils.ts";
import { formatDate } from "@/lib/utils/date";
import { AppIcons } from "@/assets/AppIcons.ts";

const modalStore = useModalStore();
const router = useRouter();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "vehicleDetails");
const vehicleId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "vehicleDetails") modalStore.onClose();
}

const { data: details, isLoading, isError, isFetching, refetch } = useVehicleDetails(vehicleId);

const { currencySymbol } = useUserPreferences();
const { isOwnedByCurrentUser } = useVehicleOwnership();
const timelineFilters = useTimelineFilters();

const vehicle = computed(() => details.value?.vehicle);
const isOwner = computed(() => isOwnedByCurrentUser(vehicle.value));

const subtitle = computed(() => {
  const v = vehicle.value;
  if (!v) return "";
  const fuel = FUEL_TYPES[v.fuelType as FuelTypeCode]?.label;
  return [v.make, v.model, v.year, fuel].filter((part) => part != null && part !== "").join(" · ");
});

// Number and unit are rendered apart so the unit can sit quieter than the figure.
type Stat = { label: string; value: string | null; unit: string };

const stat = (label: string, m: Measurement, maximumFractionDigits: number): Stat => ({
  label,
  value: m.value ? formatNumber(m.value, { maximumFractionDigits }) : null,
  unit: m.unit,
});

const lifetimeStats = computed<Stat[]>(() => {
  const s = details.value?.lifetimeStats;
  if (!s) return [];
  return [
    {
      label: "Total spent",
      value: s.totalCost ? formatNumber(s.totalCost, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null,
      unit: currencySymbol.value ?? "",
    },
    stat("Avg consumption", s.consumption, 2),
    stat("Fuel used", s.totalFuelConsumed, 1),
    stat("Distance tracked", s.totalTrackedOdometer, 0),
  ];
});

type Fact = { label: string; value: string | null; copyable?: boolean };

// Type and fuel are already in the header, so the list only carries the rest.
const vehicleFacts = computed<Fact[]>(() => {
  const v = vehicle.value;
  if (!v || !details.value) return [];
  const odometer =
    v.odometerData.value != null
      ? `${formatNumber(v.odometerData.value, { maximumFractionDigits: 0 })} ${v.odometerData.unit}`
      : null;
  const rows: Fact[] = [
    { label: "Odometer", value: odometer },
    { label: "Fuel", value: FUEL_TYPES[v.fuelType as FuelTypeCode]?.label ?? null },
    { label: "Plate", value: v.licensePlate, copyable: true },
    { label: "VIN", value: v.vin, copyable: true },
    { label: "Added", value: formatDate(details.value.createdAt) },
    { label: "Owner", value: v.owner.name },
  ];
  return rows.filter((row) => row.value != null && row.value !== "");
});

// One clipboard for the dialog; `copiedLabel` tracks which field shows the tick.
const { copy, copied, isSupported: canCopy } = useClipboard({ copiedDuring: 1500 });
const copiedLabel = ref<string | null>(null);

function copyFact(f: Fact) {
  if (f.value == null) return;
  copiedLabel.value = f.label;
  void copy(f.value);
}

function navigate(to: RouteLocationRaw) {
  modalStore.onClose();
  void router.push(to);
}

// Refills and services have no per-vehicle page, so they open the timeline
// pre-filtered to this vehicle and type (the filter state is module-scoped).
function openTimeline(type: TimelineEventType) {
  if (!vehicle.value) return;
  timelineFilters.reset();
  timelineFilters.patch({ vehicleIds: [vehicle.value.id], eventTypes: [type] });
  navigate({ name: "Timeline" });
}

type Entry = { label: string; count: number; icon: IconProps["name"]; tone: string; open: () => void };

const entries = computed<Entry[]>(() => {
  const c = details.value?.counts;
  const id = vehicle.value?.id;
  if (!c || !id) return [];
  return [
    {
      label: "Refills",
      count: c.refills,
      icon: "refill",
      tone: "text-refill bg-refill/12",
      open: () => openTimeline("refill"),
    },
    {
      label: "Services",
      count: c.serviceRecords,
      icon: "service",
      tone: "text-service bg-service/12",
      open: () => openTimeline("serviceRecord"),
    },
    {
      label: "To-dos",
      count: c.todos,
      icon: "todo",
      tone: "text-todo bg-todo/12",
      open: () => navigate({ name: "to-dos", params: { vehicleId: id } }),
    },
    {
      label: "Notes",
      count: c.notes,
      icon: "notes",
      tone: "text-note bg-note/12",
      open: () => navigate({ name: "Vehicle Notes", params: { vehicleId: id } }),
    },
  ];
});

function handleEdit() {
  if (!vehicle.value) return;
  navigate({ name: "VehicleEdit", params: { id: vehicle.value.id } });
}
</script>

<template>
  <ResponsiveDetails
    :open="isOpen"
    @update:open="handleOpenChange"
    desktop-content-class="max-w-md"
    title="Vehicle details"
  >
    <template #header>
      <UBadge size="lg" label="Vehicle details" class="bg-primary/10 text-primary">
        <template #leading>
          <Icon name="fileText" class="size-4" />
        </template>
      </UBadge>
    </template>

    <template #actions>
      <UButton
        v-if="isOwner"
        variant="soft"
        color="neutral"
        size="sm"
        :icon="AppIcons.edit"
        name="Edit vehicle"
        aria-label="Edit vehicle"
        square
        @click="handleEdit"
      />
    </template>

    <template #body>
      <div v-if="isLoading" class="flex flex-col gap-6 pb-2">
        <div class="flex items-center gap-4">
          <USkeleton class="h-19 w-26 shrink-0 rounded-xl" />
          <div class="flex flex-col gap-2">
            <USkeleton class="h-6 w-40" />
            <USkeleton class="h-4 w-48" />
          </div>
        </div>
        <section v-for="rows in [4, 5]" :key="rows" class="flex flex-col gap-1.5">
          <USkeleton class="h-3 w-24" />
          <div class="flex flex-col rounded border bg-elevated/50">
            <div
              v-for="n in rows"
              :key="n"
              :class="['flex min-h-11 items-center justify-between gap-4 px-2', n > 1 && 'row-divider']"
            >
              <USkeleton class="h-4 w-24" />
              <USkeleton class="h-4 w-20" />
            </div>
          </div>
        </section>
        <section class="flex flex-col gap-3">
          <USkeleton class="h-3 w-16" />
          <div class="grid grid-cols-2 gap-2.5">
            <div v-for="n in 4" :key="n" class="flex items-center gap-3 rounded-xl border border-default p-3">
              <USkeleton class="size-9 shrink-0 rounded-lg" />
              <USkeleton class="h-4 flex-1" />
              <USkeleton class="h-4 w-5" />
            </div>
          </div>
        </section>
      </div>

      <FetchError
        v-else-if="isError"
        title="Failed to load vehicle details"
        :refetch="refetch"
        :is-fetching="isFetching"
      />

      <div v-else-if="details && vehicle" class="flex flex-col gap-6 pb-2">
        <!-- Identity -->
        <div class="flex flex-col gap-4">
          <div class="flex items-center gap-4">
            <VehicleAvatar
              :image="vehicle.image"
              :type="vehicle.type.code"
              sizes="104px"
              class="h-19 w-26 shrink-0 rounded-xl shadow-sm ring-1 ring-default"
            />
            <div class="flex min-w-0 flex-col gap-1">
              <h3 class="text-2xl leading-tight font-semibold tracking-tight wrap-break-word text-highlighted">
                {{ vehicle.name }}
              </h3>
              <p v-if="subtitle" class="text-sm text-muted">{{ subtitle }}</p>
            </div>
          </div>
        </div>

        <!-- Lifetime stats -->
        <section class="flex flex-col gap-1.5">
          <SectionHeader>Lifetime stats</SectionHeader>
          <dl class="flex flex-col rounded border bg-elevated/50">
            <div
              v-for="(stat, i) in lifetimeStats"
              :key="stat.label"
              :class="['flex min-h-11 items-center justify-between gap-4 px-2', i > 0 && 'row-divider']"
            >
              <dt class="shrink-0 text-sm">{{ stat.label }}</dt>
              <dd class="flex min-w-0 items-baseline gap-1 text-sm">
                <template v-if="stat.value">
                  <span class="truncate font-semibold">{{ stat.value }}</span>
                  <span class="shrink-0 text-muted">{{ stat.unit }}</span>
                </template>
                <span v-else class="leading-none text-dimmed">—</span>
              </dd>
            </div>
          </dl>
        </section>

        <!-- Vehicle facts -->
        <section class="flex flex-col gap-1">
          <SectionHeader>Details</SectionHeader>
          <dl class="flex flex-col rounded border bg-elevated/50">
            <div
              v-for="(f, i) in vehicleFacts"
              :key="f.label"
              :class="['flex min-h-11 items-center justify-between gap-4 px-2', i > 0 && 'row-divider']"
            >
              <dt class="shrink-0 text-sm">{{ f.label }}</dt>
              <dd class="min-w-0 text-sm">
                <!-- Plate and VIN are the values people paste elsewhere (insurance, parts shops). -->
                <button
                  v-if="f.copyable && canCopy"
                  type="button"
                  class="group -mr-1.5 flex flex-1 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  :aria-label="`Copy ${f.label}`"
                  @click="copyFact(f)"
                >
                  <span :class="['truncate mono-data font-semibold', f.label === 'VIN' && 'tracking-wider']">
                    {{ f.value }}
                  </span>
                  <UIcon
                    :name="copied && copiedLabel === f.label ? 'i-lucide-check' : 'i-lucide-copy'"
                    :class="[
                      'size-3.5 shrink-0 transition-colors',
                      copied && copiedLabel === f.label ? 'text-success' : 'text-dimmed group-hover:text-muted',
                    ]"
                  />
                </button>
                <span v-else class="block truncate mono-data font-semibold">{{ f.value }}</span>
              </dd>
            </div>
          </dl>
        </section>

        <!-- Activity -->
        <section class="flex flex-col gap-3">
          <SectionHeader>Activity</SectionHeader>
          <div class="grid grid-cols-2 gap-2.5">
            <button
              v-for="e in entries"
              :key="e.label"
              type="button"
              class="flex min-w-0 items-center gap-3 rounded-xl border border-default p-3 text-left transition-colors hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
              @click="e.open"
            >
              <span :class="['grid size-9 shrink-0 place-items-center rounded-lg', e.tone]">
                <Icon :name="e.icon" class="size-4.5" />
              </span>
              <span class="min-w-0 flex-1 truncate text-sm font-medium text-highlighted">{{ e.label }}</span>
              <span class="mono-data text-sm font-semibold">{{ e.count }}</span>
            </button>
          </div>
        </section>
      </div>
    </template>
  </ResponsiveDetails>
</template>
