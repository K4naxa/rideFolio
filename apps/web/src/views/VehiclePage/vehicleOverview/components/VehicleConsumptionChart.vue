<script setup lang="ts">
import { computed, ref } from "vue";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";

import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useVehicleRefillSeries } from "@/lib/queries/vehicles/vehicle-queries";
import FetchError from "@/components/ui/FetchError.vue";
import { Empty, EmptyContent, EmptyTitle } from "@/components/ui/empty";

import ConsumptionChart from "@/views/VehiclePage/vehicleOverview/components/ConsumptionChart.vue";
import {
  consumptionFor,
  takeRecent,
  toConsumptionPoints,
} from "@/features/refill/lib/refill-series";
import type { TabsItem } from "@nuxt/ui/components/Tabs.d.vue.ts";

const { currentVehicleId } = useCurrentVehicle();

const {
  data: series,
  isLoading,
  isError,
  isFetching,
  refetch,
} = useVehicleRefillSeries(currentVehicleId);

// Slicing the cached lifetime series, so switching this never refetches
const refillCount = ref(30);

const visiblePoints = computed(() =>
  series.value ? takeRecent(series.value.points, refillCount.value) : [],
);

const chartData = computed(() =>
  series.value
    ? toConsumptionPoints(visiblePoints.value, series.value.units.consumptionUnitCode)
    : [],
);

// Weighted across the window rather than a mean of per-refill values, so this
// agrees with the lifetime figure on the vehicle details card.
const averageConsumption = computed(() =>
  series.value ? consumptionFor(visiblePoints.value, series.value.units.consumptionUnitCode) : null,
);

const chartFilterOptions = [
  { label: "30", value: 30 },
  { label: "60", value: 60 },
  { label: "90", value: 90 },
] satisfies TabsItem[];
</script>

<template>
  <div class="flex w-full flex-col h-60 min-h-0 md:h-85">
    <!--    <header class="mb-1 flex items-center justify-between gap-2">-->
    <!--      <h2 class="mb-1 flex items-center gap-2">-->
    <!--        <LogTypeIcon type="refill" size="default" icon="fullRefill" />-->
    <!--        Consumption-->
    <!--      </h2>-->
    <!--    </header>-->

    <!-- Chart -->
    <AppCard
      class="relative border p-0 flex-1 flex flex-col rounded-2xl h-full w-full overflow-hidden"
    >
      <header class="flex flex-col p-4">
        <AppSectionHeader>Consumption history</AppSectionHeader>

        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <!--    Consumption info      -->

            <span class="items-baseline flex gap-2">
              <span class="text-foreground font-medium text-3xl font-mono">
                {{ averageConsumption?.value ?? "N/A" }}
              </span>

              <span v-if="averageConsumption?.value != null" class="text-muted-foreground text-xs">
                {{ averageConsumption.unit }}
              </span>
            </span>
          </div>

          <div class="flex gap-1.5 items-center">
            <AppSectionHeader>Last</AppSectionHeader>
            <UTabs
              v-model="refillCount"
              :items="chartFilterOptions"
              :content="false"
              variant="pill"
              size="xs"
              :ui="{ list: 'w-full', trigger: 'flex-1' }"
            />
          </div>
        </div>
      </header>

      <div class="relative flex-1">
        <ConsumptionChart :chart-data="chartData" />

        <Transition name="fade">
          <div
            v-if="isLoading || isFetching"
            class="bg-card/30 absolute inset-0 z-10 grid place-items-center"
          >
            <span class="text-muted-foreground animate-pulse"> <Spinner class="size-12" /> </span>
          </div>
          <FetchError
            v-else-if="isError"
            title="Failed to load consumption data"
            :refetch="refetch"
            :isFetching="isFetching"
            class="bg-background/80 absolute inset-0 z-10"
          />
          <Empty
            v-else-if="chartData && chartData.length < 1"
            class="absolute inset-0 grid place-items-center pt-4!"
          >
            <EmptyContent>
              <EmptyTitle>Not enough data</EmptyTitle>
              <p class="text-muted-foreground m-auto text-center">
                Not enough data to display consumption chart.
              </p>
            </EmptyContent>
          </Empty>
        </Transition>
      </div>
    </AppCard>
  </div>
</template>
