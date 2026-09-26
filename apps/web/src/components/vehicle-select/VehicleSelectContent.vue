<script setup lang="ts">
import type { Vehicle } from "@repo/validation";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Spinner } from "@/components/ui/spinner";

const props = defineProps<{
  vehicles: Vehicle[] | undefined;
  isLoading: boolean;
  isError: boolean;
  selectedVehicle?: Vehicle | undefined;
  /** Multi-select: every id in here is marked selected, instead of `selectedVehicle`. */
  selectedIds?: string[];
}>();

function isSelected(vehicle: Vehicle) {
  return props.selectedIds ? props.selectedIds.includes(vehicle.id) : vehicle.id === props.selectedVehicle?.id;
}

const emit = defineEmits<{
  select: [value: string];
}>();
</script>

<template>
  <div v-if="isLoading" class="flex h-full w-full items-center justify-center py-4">
    <spinner class="size-6" />
  </div>
  <fetch-error
    v-else-if="!vehicles || isError"
    class="p-4!"
    title="Error"
    message="Something went wrong while loading vehicles"
  />
  <UEmpty
    v-else-if="vehicles.length < 1"
    class="p-12!"
    title="No vehicles"
    description="Create your first vehicle to see it here"
  />

  <ul v-else class="scrollbar-macos w-full space-y-2 overflow-y-auto">
    <li
      v-for="vehicle in vehicles"
      v-bind:key="vehicle.id"
      @click="emit('select', vehicle.id)"
      class="hover:bg-elevated flex cursor-pointer items-center justify-between rounded select-none"
    >
      <VehicleItem
        variant="small"
        :is-active="isSelected(vehicle)"
        :key="vehicle.id"
        :vehicle="vehicle"
        class=""
      />
      <Icon name="check" v-if="isSelected(vehicle)" class="text-muted mr-2" />
    </li>
  </ul>
</template>
