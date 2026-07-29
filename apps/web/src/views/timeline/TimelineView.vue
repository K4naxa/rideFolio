<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useTimelineQuery } from "@/lib/queries/timeline/timeline-query.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import type { TimelineEventType, TimelineItem, TimelineQueryInput } from "@repo/validation";
import { computed, ref } from "vue";
import { useTimeAgoIntl } from "@vueuse/core";
import VehicleSelect from "../../components/vehicle-select/VehicleSelect.vue";
import DateInput from "@/components/forms/DateInput.vue";
import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import ScrollableNav from "@/components/ui/ScrollableNav.vue";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useModalStore } from "@/stores/modal.ts";
import { Spinner } from "@/components/ui/spinner";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";
import { formatDateTime } from "@/lib/utils.ts";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons.ts";

// ─── Filters state ──────────────────────────────────────────────────────────

const filters = ref<TimelineQueryInput>({
  vehicleId: undefined,
  limit: 20,
  eventTypes: [],
  startDate: null,
  endDate: null,
});

const tempVehicleId = ref<string>("");
const tempStartDate = ref<Date | undefined>(undefined);
const tempEndDate = ref<Date | undefined>(undefined);

// ─── Query ───────────────────────────────────────────────────────────────────

const { currencySymbol } = useUserPreferences();
const { getVehicleName } = useVehicleLookup();
const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
  useTimelineQuery(filters);
const { data: vehicles } = useVehicles();

const allItems = computed<TimelineItem[]>(() => data.value?.pages.flatMap((p) => p.items) ?? []);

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
  if (filters.value.vehicleId) c++;
  if (filters.value.startDate) c++;
  if (filters.value.endDate) c++;
  return c;
});

const applyFilters = (close: () => void) => {
  filters.value = {
    ...filters.value,
    vehicleId: tempVehicleId.value || undefined,
    startDate: tempStartDate.value ? new Date(tempStartDate.value) : null,
    endDate: tempEndDate.value ? new Date(tempEndDate.value) : null,
  };
  close();
};

const clearAdvancedFilters = (close: () => void) => {
  tempVehicleId.value = "";
  tempStartDate.value = undefined;
  tempEndDate.value = undefined;
  filters.value = { ...filters.value, vehicleId: undefined, startDate: null, endDate: null };
  close();
};

const clearAllFilters = () => {
  filters.value = {
    vehicleId: undefined,
    limit: 20,
    eventTypes: [],
    startDate: null,
    endDate: null,
  };
};

const activeFilterCount = computed(
  () => advancedFilterCount.value + (filters.value.eventTypes?.length ?? 0),
);

// ─── Vehicle name helper ─────────────────────────────────────────────────────

const selectedVehicleName = computed(
  () =>
    vehicles.value?.find((v) => v.vehicleData.id === filters.value.vehicleId)?.vehicleData.name ??
    null,
);

// ─── Per-type display config ─────────────────────────────────────────────────

const typeConfig = {
  refill: {
    label: "Fuel Refill",
  },
  maintenance: {
    icon: "maintenance" as const,
    label: "Maintenance",
  },
  todo: {
    label: "Task Completed",
  },
} as const;

const isMobile = useIsMobile();
const modalStore = useModalStore();

// ─── UTimeline items ─────────────────────────────────────────────────────────

const timelineItems = computed(() =>
  allItems.value.map((item) => ({
    value: `${item.type}-${item.data.id}`,
    date: String(item.timestamp),
    typeLabel: typeConfig[item.type].label,
    type: item.type,
    vehicleLabel: getVehicleName(item.data.vehicleId),
    raw: item,
  })),
);

function handleSelect(_event: Event, item: { raw: TimelineItem }) {
  switch (item.raw.type) {
    case "refill":
      modalStore.onOpen("refillDetails", item.raw.data.id);
      break;
    case "maintenance":
      modalStore.onOpen("maintenanceDetails", item.raw.data.id);
      break;
    case "todo":
      modalStore.onOpen("todoDetails", item.raw.data.id);
      break;
  }
}
</script>

<template>
  <MobileHeader title="Timeline">
    <template #actions>
      <UButton
        v-if="activeFilterCount > 0"
        :leading-icon="AppIcons.close"
        variant="link"
        color="neutral"
        label="Clear"
        @click="clearAllFilters"
      />

      <ResponsivePopover title="Filters" description="Select custom filters for the timeline view.">
        <template #trigger>
          <UChip :show="advancedFilterCount > 0" :text="advancedFilterCount" size="3xl">
            <UButton
              variant="outline"
              color="neutral"
              square
              active-color="primary"
              :active="advancedFilterCount > 0"
              :leading-icon="AppIcons.filter"
            >
              <span class="hidden sm:inline">Filters</span>
            </UButton>
          </UChip>
        </template>

        <template #content>
          <div class="gaps-sm flex flex-col md:w-sm">
            <VehicleSelect
              placeholder="Select a vehicle"
              :value="tempVehicleId"
              @value-change="(value: string) => (tempVehicleId = value)"
            />
            <div class="gaps-sm grid grid-cols-2">
              <DateInput placeholder="Select a date" label="From" v-model="tempStartDate" />
              <DateInput placeholder="Select a date" label="To" v-model="tempEndDate" />
            </div>
          </div>
        </template>

        <template #footer="{ close }">
          <UButton
            variant="outline"
            size="lg"
            color="neutral"
            label="Clear filters"
            class="justify-center"
            @click="clearAdvancedFilters(close)"
            v-if="advancedFilterCount > 0"
          />
          <UButton label="Apply" size="lg" class="justify-center" @click="applyFilters(close)" />
        </template>
      </ResponsivePopover>
    </template>
  </MobileHeader>

  <UContainer class="pt-4 sm:pt-6">
    <header class="mb-4 hidden md:block"><h1>Timeline</h1></header>

    <!-- ── Type filter chips + advanced filters ──────────────── -->
    <div class="bg-background top-0 z-10 mb-4 flex w-full items-center gap-4 md:sticky">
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

        <ResponsivePopover
          title="Filters"
          description="Select custom filters for the timeline view."
        >
          <template #trigger>
            <UChip :show="advancedFilterCount > 0" :text="advancedFilterCount" size="3xl">
              <UButton
                variant="outline"
                color="neutral"
                :leading-icon="AppIcons.filter"
                size="lg"
                active-color="primary"
                :active="advancedFilterCount > 0"
              >
                Filters
              </UButton>
            </UChip>
          </template>

          <template #content>
            <div class="gaps-sm flex flex-col md:w-sm">
              <VehicleSelect
                placeholder="Select a vehicle"
                :value="tempVehicleId"
                @value-change="(value: string) => (tempVehicleId = value)"
              />
              <div class="gaps-sm grid grid-cols-2">
                <DateInput placeholder="Select a date" label="From" v-model="tempStartDate" />
                <DateInput placeholder="Select a date" label="To" v-model="tempEndDate" />
              </div>
            </div>
          </template>

          <template #footer="{ close }">
            <UButton
              variant="outline"
              color="neutral"
              class="justify-center"
              label="Clear filters"
              @click="clearAdvancedFilters(close)"
            />
            <UButton label="Apply" class="justify-center" @click="applyFilters(close)" />
          </template>
        </ResponsivePopover>
      </div>
    </div>

    <!-- ── Active advanced-filter badges ───────────────────────── -->
    <div
      v-if="selectedVehicleName || filters.startDate || filters.endDate"
      class="mb-4 flex flex-wrap items-center gap-2"
    >
      <span class="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
        >Filtered by</span
      >

      <Badge v-if="selectedVehicleName" variant="secondary" class="gap-1">
        <Icon name="car" size="sm" />
        {{ selectedVehicleName }}
      </Badge>
      <Badge v-if="filters.startDate" variant="secondary" class="gap-1">
        <Icon name="calendar" size="sm" />
        From {{ new Date(filters.startDate).toLocaleDateString() }}
      </Badge>
      <Badge v-if="filters.endDate" variant="secondary" class="gap-1">
        <Icon name="calendar" size="sm" />
        To {{ new Date(filters.endDate).toLocaleDateString() }}
      </Badge>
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
      <div v-else key="timeline" class="flex flex-col">
        <UTimeline
          :items="timelineItems"
          color="neutral"
          @select="handleSelect"
          :ui="{
            indicator: 'bg-background shrink-0',
            date: 'float-end ms-1 cursor-default',
            description:
              'px-3 py-2.5 bg-elevated/50   border border-default mt-2 rounded text-foreground cursor-pointer',
          }"
        >
          <template #indicator="{ item }">
            <LogTypeIcon v-if="item" :type="item.type" class="rounded-full" />
          </template>
          <template #title="{ item }">
            <span class="font-medium">{{ item.typeLabel }}</span>
            <span v-if="item.vehicleLabel" class="text-muted-foreground ml-1 font-normal">·</span>
            <span class="text-muted-foreground ml-1 font-normal"> {{ item.vehicleLabel }}</span>
          </template>

          <template #date="{ item }">
            <UTooltip :text="formatDateTime(item.date)">
              <span>{{ useTimeAgoIntl(new Date(item.date)) }}</span>
            </UTooltip>
          </template>

          <template #description="{ item }">
            <!-- ── Refill ── -->
            <div v-if="item.raw.type === 'refill'" class="flex flex-col gap-2">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span class="inline-flex items-baseline gap-1">
                  <span class="text-default text-base leading-none font-medium tracking-tight">
                    {{ item.raw.data.fuelVolume.value }}
                  </span>
                  <span class="text-muted text-sm font-medium">
                    {{ item.raw.data.fuelVolume.unit }}
                  </span>
                </span>
                <span
                  v-if="item.raw.data.costTotal != null"
                  class="bg-border h-4 w-px"
                  aria-hidden="true"
                />
                <span
                  v-if="item.raw.data.costTotal != null"
                  class="text-foreground/80 text-sm font-medium"
                >
                  {{ item.raw.data.costTotal.toFixed(2) }} {{ currencySymbol }}
                </span>

                <UTooltip
                  v-if="item.raw.data.fullRefill"
                  :delayDuration="200"
                  text="Tank was fully refilled"
                >
                  <UBadge
                    v-if="item.raw.data.fullRefill"
                    variant="subtle"
                    color="success"
                    label="Full"
                  />
                </UTooltip>
                <UTooltip v-else :delayDuration="200" text="Tank was partially refilled">
                  <UBadge variant="subtle" color="neutral" label="Partial" />
                </UTooltip>

                <UTooltip
                  v-if="item.raw.data.skippedRefill"
                  :delayDuration="200"
                  text="Previous refill was not logged"
                >
                  <UBadge variant="subtle" label="Missed prior" color="warning" />
                </UTooltip>
              </div>

              <div
                class="text-foreground/80 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]"
              >
                <span class="inline-flex items-center gap-1.5">
                  <Icon name="odoDistance" size="sm" class="text-muted-foreground" />
                  <span class="font-medium">{{
                    item.raw.data.odometer.value?.toLocaleString() ?? "N/A"
                  }}</span>
                  <span class="text-muted-foreground">{{ item.raw.data.odometer.unit }}</span>
                </span>
                <span v-if="item.raw.data.consumption" class="inline-flex items-center gap-1.5">
                  <Icon name="droplets" size="sm" class="text-muted-foreground" />
                  <span class="font-medium">{{
                    item.raw.data.consumption.value?.toFixed(2) ?? "N/A"
                  }}</span>
                  <span class="text-muted-foreground">{{ item.raw.data.consumption.unit }}</span>
                </span>
                <span
                  v-if="item.raw.data.pricePerUnit != null"
                  class="inline-flex items-center gap-1"
                >
                  <span class="font-medium"
                    >{{ item.raw.data.pricePerUnit.toFixed(3) }} {{ currencySymbol }}</span
                  >
                  <span class="text-muted-foreground">/{{ item.raw.data.fuelVolume.unit }}</span>
                </span>
              </div>

              <p
                v-if="item.raw.data.notes"
                class="bg-muted text-foreground/80 mt-1 rounded-sm px-2.5 py-1.5 text-[12.5px] italic"
              >
                {{ item.raw.data.notes }}
              </p>
            </div>

            <!-- ── Maintenance ── -->
            <div v-else-if="item.raw.type === 'maintenance'" class="flex flex-col gap-2">
              <p class="text-foreground text-base leading-snug font-medium">
                {{ item.raw.data.title }}
              </p>

              <div
                class="text-foreground/80 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]"
              >
                <span v-if="item.raw.data.serviceProvider" class="inline-flex items-center gap-1.5">
                  <Icon name="location" size="sm" class="text-muted-foreground" />
                  <span>{{ item.raw.data.serviceProvider }}</span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <Icon name="odoDistance" size="sm" class="text-muted-foreground" />
                  <span class="font-medium">{{
                    item.raw.data.odometerData.value?.toLocaleString() ?? "N/A"
                  }}</span>
                  <span class="text-muted-foreground">{{ item.raw.data.odometerData.unit }}</span>
                </span>
                <span
                  v-if="item.raw.data.costTotal != null"
                  class="inline-flex items-center gap-1.5"
                >
                  <Icon name="billing" size="sm" class="text-muted-foreground" />
                  <span class="font-medium"
                    >{{ item.raw.data.costTotal.toFixed(2) }} {{ currencySymbol }}</span
                  >
                </span>
              </div>

              <div v-if="item.raw.data.parts.length" class="flex flex-wrap gap-1">
                <UBadge
                  variant="soft"
                  color="neutral"
                  v-for="part in item.raw.data.parts.slice(0, 4)"
                  :key="part.groupId"
                  :label="part.customName ?? part.partCode"
                />

                <UBadge
                  variant="soft"
                  color="neutral"
                  size="sm"
                  :icon="AppIcons.plus"
                  :label="item.raw.data.parts.length - 4"
                  v-if="item.raw.data.parts.length > 4"
                />
              </div>
            </div>

            <!-- ── Todo completed ── -->
            <div v-else-if="item.raw.type === 'todo'" class="flex flex-col gap-1.5">
              <div class="flex items-center gap-2">
                <span
                  class="bg-todo text-todo-foreground inline-flex size-4.5 items-center justify-center rounded-full"
                >
                  <Icon name="check" class="size-3" />
                </span>
                <span
                  class="text-foreground decoration-muted-foreground/50 text-sm font-medium line-through"
                >
                  {{ item.raw.data.title }}
                </span>
              </div>
              <p v-if="item.raw.data.description" class="text-muted-foreground ml-6.5 text-[13px]">
                {{ item.raw.data.description }}
              </p>
            </div>
          </template>
        </UTimeline>

        <!-- Load more / End indicator -->
        <div class="mt-6 flex justify-center pb-8">
          <UButton
            v-if="hasNextPage"
            variant="outline"
            color="neutral"
            size="sm"
            :disabled="isFetchingNextPage"
            @click="fetchNextPage()"
          >
            <Icon v-if="isFetchingNextPage" name="retry" class="animate-spin" />
            {{ isFetchingNextPage ? "Loading…" : "Load more" }}
          </UButton>
          <p v-else class="text-muted-foreground text-xs">All events loaded</p>
        </div>
      </div>
    </Transition>
  </UContainer>
</template>
