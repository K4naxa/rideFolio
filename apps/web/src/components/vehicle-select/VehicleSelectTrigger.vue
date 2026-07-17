<script setup lang="ts">
import { cn } from "@/lib/utils.ts";
import type { TAccessibleVehicle } from "@repo/validation";

const props = defineProps<{
  selectedVehicle: TAccessibleVehicle | undefined;
  placeholder?: string;
}>();
</script>

<template>
  <button
    type="button"
    :class="
      selectedVehicle
        ? cn('bg-default flex h-fit w-full items-center justify-between rounded border p-0!')
        : cn('inputField justify-between')
    "
  >
    <template v-if="props.selectedVehicle">
      <VehicleItem :vehicle="props.selectedVehicle.vehicleData" variant="small" />
    </template>
    <template v-else>
      <span class="text-muted-foreground py-2">{{ props.placeholder }}</span>
    </template>
    <Icon name="chevronDown" :class="['text-muted-foreground', props.selectedVehicle && 'mr-2']" />
  </button>
</template>
