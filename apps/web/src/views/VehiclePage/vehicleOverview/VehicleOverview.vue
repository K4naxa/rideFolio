<script setup lang="ts">
import VehicleConsumptionChart from "./components/VehicleConsumptionChart.vue";

import OverviewShoppinglist from "@/views/VehiclePage/vehicleOverview/components/OverviewShoppinglist.vue";
import OverviewNotesList from "@/views/VehiclePage/vehicleOverview/components/OverviewNotesList.vue";
import TodoPreviewSection from "@/features/todos/components/TodoPreviewSection.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";

const { currentVehicleId } = useCurrentVehicle();
</script>
<template>
  <div class="gaps-lg mb-12 flex w-full flex-col">
    <!-- First row -->

    <div class="flex h-60 min-h-0 w-full md:h-80">
      <VehicleConsumptionChart />
    </div>

    <!-- second row -->
    <div class="gaps-lg grid min-h-0 w-full xl:grid-cols-2">
      <!-- Right column -->
      <TodoPreviewSection :vehicleId="currentVehicleId" />
      <OverviewShoppinglist />

      <div class="col-span-full flex w-full min-w-0">
        <OverviewNotesList />
      </div>
    </div>
  </div>
</template>
