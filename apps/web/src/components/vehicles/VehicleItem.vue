<script setup lang="ts">
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import type { Vehicle } from "@repo/validation";
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    vehicle: Vehicle | null | undefined;
    variant?: "default" | "small";
    showOdometer?: boolean;
  }>(),
  {
    variant: "default",
    showOdometer: false,
  },
);

defineEmits<{
  click: [event: MouseEvent];
}>();
</script>

<template>
  <div class="flex w-full items-center gap-4 rounded py-2" v-bind="$attrs">
    <VehicleAvatar
      :image="props.vehicle?.image"
      :type="props.vehicle?.type.code"
      sizes="84px"
      :class="cn('aspect-3/2 h-10 w-fit shrink-0  ', props.variant === 'small' && 'h-14')"
    />
    <div class="overflow-hidden truncate">
      <h3 :class="cn('truncate text-start text-base leading-tight font-medium')">
        {{ props.vehicle?.name }}
      </h3>
      <div class="text-muted flex text-xs items-end">
        <span v-if="props.vehicle?.make" class="truncate">
          {{ props.vehicle?.make }}

          {{ props.vehicle?.model }}
        </span>
      </div>
    </div>

    <div class="ml-auto flex gap-3 items-center" v-if="props.showOdometer">
      <span class="mono-data text-xs text-toned">
        {{ vehicle?.odometerData.value }}
        {{ vehicle?.odometerData.unit }}
      </span>
    </div>
  </div>
</template>
