<script setup lang="ts">
import VehicleConsumptionChart from "./components/VehicleConsumptionChart.vue";

import OverviewNotesList from "@/views/VehiclePage/vehicleOverview/components/OverviewNotesList.vue";
import TodoPreviewSection from "@/features/todos/components/TodoPreviewSection.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import DashboardReminders from "@/views/Dashboard/components/DashboardReminders.vue";

const { currentVehicleId } = useCurrentVehicle();
</script>
<template>
  <UContainer class="gaps-md mb-12 flex w-full flex-col py-4 sm:py-6">
    <!-- First row -->

    <VehicleConsumptionChart />

    <!-- second row -->
    <div class="gaps-md grid min-h-0 w-full xl:grid-cols-2">
      <!-- Right column -->
      <TodoPreviewSection :vehicleId="currentVehicleId" />
      <DashboardReminders />

      <div class="col-span-full flex w-full min-w-0">
        <OverviewNotesList />
      </div>
    </div>
  </UContainer>
</template>
