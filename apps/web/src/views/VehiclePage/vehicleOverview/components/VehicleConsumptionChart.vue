<script setup lang="ts">
import { computed, ref } from "vue";
import { useAverage } from "@vueuse/math";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";

import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useVehicleConsumptionChart } from "@/lib/queries/vehicles/vehicle-queries";
import FetchError from "@/components/ui/FetchError.vue";
import { Empty, EmptyContent, EmptyTitle } from "@/components/ui/empty";
import { Card, CardHeader } from "@/components/ui/card";

import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import ConsumptionChart from "@/views/VehiclePage/vehicleOverview/components/ConsumptionChart.vue";
import { type ConsumptionChartFilterValues } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";

const { currentVehicleId } = useCurrentVehicle();

const chartFilter = ref<ConsumptionChartFilterValues>({
  mode: "count",
  count: 30,
});

const {
  data: chartData,
  isLoading,
  isError,
  isFetching,
  refetch,
} = useVehicleConsumptionChart(currentVehicleId, chartFilter);

const averageConsumption = useAverage(() => chartData.value?.map((entry) => entry.consumption.value!) || []);
const avgConsumptionDisplay = computed(() => (chartData.value?.length ? averageConsumption.value.toFixed(1) : null));
</script>

<template>
  <div class="flex h-full w-full flex-col">
    <header class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="refill" size="default" icon="fullRefill" />
        Consumption
      </h2>
    </header>

    <!-- Chart -->
    <Card class="border-border relative flex h-full w-full flex-1 border pb-0! shadow-none">
      <CardHeader class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-muted-foreground text-sm">Avg.</span>

          <UBadge label="Avg." variant="soft" color="neutral" class="items-center gap-1 text-sm">
            <span v-if="avgConsumptionDisplay" class="text-foreground font-medium">
              {{ avgConsumptionDisplay }}
            </span>
            <span v-else class="text-muted-foreground text-xs font-thin"> N/A </span>

            <span v-if="chartData?.length" class="text-muted-foreground text-xs">
              {{ chartData[0].consumption?.unit ?? "L" }}
            </span>
          </UBadge>
        </div>

        <UButton variant="outline" color="neutral" :trailing-icon="AppIcons.chevronDown" disabled>
          Last 30 refills
        </UButton>
      </CardHeader>
      <div class="relative flex-1">
        <ConsumptionChart :chart-data="chartData" />

        <Transition name="fade">
          <div v-if="isLoading" class="bg-card/30 absolute inset-0 z-10 grid place-items-center">
            <span class="text-muted-foreground animate-pulse"> <Spinner class="size-12" /> </span>
          </div>
          <FetchError
            v-else-if="isError"
            title="Failed to load consumption data"
            :refetch
            :isFetching
            class="bg-background/80 absolute inset-0 z-10"
          />
          <Empty v-else-if="chartData && chartData.length < 1" class="absolute inset-0 grid place-items-center pt-4!">
            <EmptyContent>
              <EmptyTitle>Not enough data</EmptyTitle>
              <p class="text-muted-foreground m-auto text-center">Not enough data to display consumption chart.</p>
            </EmptyContent>
          </Empty>
        </Transition>
      </div>
    </Card>
  </div>
</template>
