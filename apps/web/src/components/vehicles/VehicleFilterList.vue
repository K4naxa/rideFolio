<script setup lang="ts">
/**
 * The vehicle panel for an AppToolbarFilter: an AppFilterOptionList with each
 * vehicle's avatar in the leading column. Single-choice pages build options
 * with `useVehicleFilter`; the timeline brings its own multi-choice ones.
 *
 * It owns the avatar lookup because an option is a filter, not a vehicle.
 * Options whose id is not a vehicle ("All vehicles") get a hatch the same size
 * as an avatar, which keeps the labels aligned.
 */
import { computed } from "vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import AppFilterOptionList from "@/components/app/toolbar/AppFilterOptionList.vue";
import type { FilterOption } from "@/components/app/toolbar/toolbarSurface.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";

defineProps<{ options: FilterOption[] }>();
defineEmits<{ select: [FilterOption] }>();

const { data: vehicles } = useVehicles();
const vehicleById = computed(() => new Map((vehicles.value ?? []).map((v) => [v.id, v])));
</script>

<template>
  <AppFilterOptionList :options="options" @select="$emit('select', $event)">
    <template #leading="{ option }">
      <VehicleAvatar
        v-if="vehicleById.get(option.id)"
        :image="vehicleById.get(option.id)!.image"
        :type="vehicleById.get(option.id)!.type.code"
        sizes="42px"
        class="aspect-3/2 h-7 w-fit shrink-0 rounded-sm"
      />
      <span v-else class="h-7 w-10.5 shrink-0 rounded-sm hatch-surface" aria-hidden="true" />
    </template>
  </AppFilterOptionList>
</template>
