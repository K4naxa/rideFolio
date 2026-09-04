<script setup lang="ts">
/**
 * The vehicle list, shared by the bar's popover and the drawer.
 *
 * It owns the avatar lookup because `vehicleOptions` is the one thing that
 * cannot carry it — the option is a filter, not a vehicle.
 */
import { computed } from "vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import TimelineFilterOption from "./TimelineFilterOption.vue";

const { vehicleOptions } = useTimelineFilters();
const { data: vehicles } = useVehicles();

const vehicleById = computed(() => new Map((vehicles.value ?? []).map((v) => [v.id, v])));
</script>

<template>
  <ul>
    <TimelineFilterOption v-for="vehicle in vehicleOptions" :key="vehicle.id" :option="vehicle">
      <template #leading>
        <VehicleAvatar
          v-if="vehicleById.get(vehicle.id)"
          :image="vehicleById.get(vehicle.id)!.image"
          :type="vehicleById.get(vehicle.id)!.type.code"
          class="aspect-3/2 h-7 w-fit shrink-0 rounded-sm"
        />
        <!-- "All vehicles" has no avatar; the hatch keeps the labels aligned. -->
        <span v-else class="hatch-surface h-7 w-10.5 shrink-0 rounded-sm" aria-hidden="true" />
      </template>
    </TimelineFilterOption>
  </ul>
</template>
