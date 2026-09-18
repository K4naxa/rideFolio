<script setup lang="ts">
import { cn } from "@/lib/utils.ts";
import type { Vehicle } from "@repo/validation";

const props = defineProps<{
  selectedVehicle: Vehicle | undefined;
  placeholder?: string;
}>();
</script>

<template>
  <UButton type="button" variant="subtle">
    <template v-if="props.selectedVehicle">
      <VehicleItem :vehicle="props.selectedVehicle" variant="small" />
    </template>
    <template v-else>
      <span class="text-muted py-2">{{ props.placeholder }}</span>
    </template>
    <Icon name="chevronDown" :class="['text-muted', props.selectedVehicle && 'mr-2']" />
  </UButton>
</template>
