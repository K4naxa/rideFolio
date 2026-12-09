<script setup lang="ts">
/**
 * A quick-toggle chip for AppToolbar's `#chips` row — the one-tap filters that
 * stay on screen at every width (to-do due status, pinned notes).
 *
 * Pressed is a tinted fill with an accent border rather than solid accent, so a
 * row of several pressed chips stays calm. `#leading` takes a status dot or an
 * icon; `count` is the tabular number on the right.
 */
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  label: string;
  pressed: boolean;
  count?: number;
  /** Dims the chip when there is nothing behind it, without disabling it. */
  muted?: boolean;
}>();

defineEmits<{ toggle: [] }>();
</script>

<template>
  <button
    type="button"
    :aria-pressed="props.pressed"
    :aria-label="props.count === undefined ? props.label : `${props.label}: ${props.count}`"
    :class="
      cn(
        'flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors outline-none',
        'focus-visible:ring-2 focus-visible:ring-primary/50',
        props.pressed
          ? 'border-primary/60 bg-primary/10 text-highlighted'
          : 'border-default bg-default text-default hover:bg-elevated/60',
      )
    "
    @click="$emit('toggle')"
  >
    <span class="flex items-center gap-2">
      <slot name="leading" />
      <span :class="cn('whitespace-nowrap', props.muted && !props.pressed && 'text-muted')">{{ props.label }}</span>
    </span>
    <span v-if="props.count !== undefined" :class="cn('mono-data text-sm', props.muted && 'text-dimmed')">
      {{ props.count }}
    </span>
  </button>
</template>
