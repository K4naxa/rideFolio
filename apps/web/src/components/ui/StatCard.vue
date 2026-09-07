<script setup lang="ts">
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";

defineOptions({
  inheritAttrs: true,
});

const props = defineProps<{
  icon?: IconProps["name"];
  label: string;
  value: string | number;
  size?: "sm";
}>();
</script>

<template>
  <div
    v-bind="$attrs"
    :class="
      cn('bg-muted/50 flex items-center gap-3 rounded px-3 py-2.5', size === 'sm' && 'px-2 py-1.5')
    "
  >
    <Icon v-if="props.icon" :name="props.icon" class="text-muted shrink-0" />

    <div class="flex flex-col">
      <!--      Label -->
      <span
        :class="
          cn(
            'text-default leading-tight font-medium tabular-nums',
            size === 'sm' ? 'text-xs' : 'text-base',
          )
        "
      >
        {{ props.value }}
      </span>
      <span class="text-muted text-xs leading-tight"> {{ props.label }}</span>
    </div>
  </div>
</template>
