<script setup lang="ts">
import Skeleton from "@/components/ui/skeleton/Skeleton.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import type { BasicVehicle } from "@repo/validation";
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    vehicle?: BasicVehicle | null | undefined;
    variant?: "default" | "small";
  }>(),
  {
    variant: "default",
  },
);

defineEmits<{
  click: [event: MouseEvent];
}>();
</script>

<template>
  <div v-if="!props.vehicle" class="flex w-full items-center gap-4" v-bind="$attrs">
    <Skeleton :class="cn('aspect-video h-16 w-fit shrink-0 rounded-md', props.variant === 'small' && 'h-12')" />
    <div>
      <Skeleton class="mb-2 h-4 w-32 rounded-md" />
      <Skeleton class="h-3 w-48 rounded-md" />
    </div>
  </div>

  <div v-else class="flex w-full items-center gap-4 rounded p-1" v-bind="$attrs">
    <VehicleAvatar
      :image="props.vehicle?.image"
      :type="props.vehicle?.type.code"
      :class="
        cn('aspect-video h-16 w-fit shrink-0 rounded-sm bg-(--surface-3)/60', props.variant === 'small' && 'h-14')
      "
    />
    <div class="overflow-hidden">
      <h3 :class="cn('truncate text-start text-base leading-tight font-medium')">
        {{ props.vehicle?.name }}
      </h3>
      <div :class="cn('text-muted-foreground flex', props.variant === 'small' && 'text-sm')">
        <span v-if="props.vehicle?.make" class="truncate"> {{ props.vehicle?.make }} </span>
        <span v-if="props.vehicle?.model" class="beforeDot truncate">
          {{ props.vehicle?.model }}
        </span>
      </div>
    </div>
  </div>
</template>
