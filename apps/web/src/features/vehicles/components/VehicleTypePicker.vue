<!-- VehicleTypePicker.vue -->
<script setup lang="ts">
import type { VehicleCategory } from "@repo/validation";
import { computed } from "vue";
import Icon from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";
import { vehicleTypeIcon, vehicleTypeLabel } from "../lib/vehicleType.ts";

const props = defineProps<{
  items: VehicleCategory[];
  /** A vehicle's type is fixed once it exists: show the chosen one, read-only. */
  locked?: boolean;
}>();

const model = defineModel<string>();

// Roving tabindex, as in PillTabs: the group is a single Tab stop and the arrow
// keys move the choice. With nothing picked yet, the first tile holds the stop.
const tabStop = computed(() =>
  Math.max(
    0,
    props.items.findIndex((item) => item.code === model.value),
  ),
);

function onKeydown(event: KeyboardEvent, index: number) {
  const dir =
    event.key === "ArrowRight" || event.key === "ArrowDown"
      ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : 0;
  if (!dir) return;
  event.preventDefault();

  const next = (index + dir + props.items.length) % props.items.length;
  model.value = props.items[next]!.code;
  const radios = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>("[role=radio]");
  radios?.[next]?.focus();
}
</script>

<template>
  <div
    v-if="locked"
    data-testid="vehicle-type-locked"
    class="bg-muted text-default flex h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium"
  >
    <Icon :name="vehicleTypeIcon(model)" class="text-primary size-4.5" />
    <span>{{ model ? vehicleTypeLabel(model) : "" }}</span>
    <UIcon name="i-lucide-lock" class="text-dimmed ml-auto size-3.5" aria-hidden="true" />
  </div>

  <div v-else role="radiogroup" aria-label="Vehicle type" class="grid grid-cols-4 gap-2">
    <button
      v-for="(item, index) in items"
      :key="item.code"
      type="button"
      role="radio"
      :aria-checked="item.code === model"
      :tabindex="index === tabStop ? 0 : -1"
      :class="
        cn(
          'bg-default flex h-15.5 flex-col items-center justify-center gap-1.5 rounded-lg text-xs font-medium ring ring-accented ring-inset transition-[color,background-color,box-shadow] sm:h-17 sm:text-sm',
          'focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2',
          item.code === model
            ? 'bg-primary/10 text-highlighted ring-primary ring-[1.5px]'
            : 'text-muted hover:text-default',
        )
      "
      @click="model = item.code"
      @keydown="onKeydown($event, index)"
    >
      <Icon :name="vehicleTypeIcon(item.code)" :class="cn('size-5', item.code === model && 'text-primary')" />
      {{ vehicleTypeLabel(item.code) }}
    </button>
  </div>
</template>
