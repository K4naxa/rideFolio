<script setup lang="ts">
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    label: string;
    value: string | number;
    size?: "sm" | "md" | "lg";
  }>(),
  {
    size: "sm",
  },
);
</script>

<template>
  <div class="flex flex-col gap-0.5">
    <span
      class="text-muted-foreground"
      :class="
        cn(
          props.size === 'sm'
            ? 'text-xs'
            : props.size === 'md'
              ? 'text-md leading-tight'
              : props.size === 'lg' && 'text-base leading-tight',
        )
      "
    >
      {{ props.label }}
    </span>
    <span
      class="text-foreground font-medium mono-data"
      :class="
        cn(
          props.size === 'sm'
            ? 'text-sm'
            : props.size === 'md'
              ? 'text-base leading-tight'
              : props.size === 'lg' && 'text-lg leading-tight',
        )
      "
    >
      <slot name="value">{{ props.value }}</slot>
    </span>
  </div>
</template>
