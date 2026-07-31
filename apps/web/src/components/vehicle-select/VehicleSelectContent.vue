<script setup lang="ts">
import type { Vehicle } from "@repo/validation";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Spinner } from "@/components/ui/spinner";

const props = defineProps<{
  vehicles: Vehicle[] | undefined;
  isLoading: boolean;
  isError: boolean;
  selectedVehicle: Vehicle | undefined;
}>();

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

  <ul v-else class="scrollbar-macos max-h-72 w-full space-y-2 overflow-y-auto">
    <li
      v-for="vehicle in vehicles"
      v-bind:key="vehicle.id"
      @click="emit('select', vehicle.id)"
      class="hover:bg-sidebar-accent flex cursor-pointer items-center justify-between rounded select-none"
    >
      <VehicleItem
        variant="small"
        :is-active="vehicle.id === props.selectedVehicle?.id"
        :key="vehicle.id"
        :vehicle="vehicle"
        class=""
      />
      <Icon
        name="check"
        v-if="selectedVehicle?.id === vehicle.id"
        class="text-muted-foreground mr-2"
      />
    </li>
  </ul>
</template>
