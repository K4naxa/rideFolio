<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";
import type { TimelineDetail } from "../lib/timelineEntry.ts";

/**
 * Icon-led metadata. The glyph does the separating a middot used to do; the
 * visually hidden label gives screen readers what the glyph says.
 */
const props = defineProps<{
  details: TimelineDetail[];
  vehicleName?: string;
  /** Consumption, when the layout has no column for it. Decorative: the row describes it once. */
  metric?: string | null;
  metricClass?: HTMLAttributes["class"];
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <span :class="cn('flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted', props.class)">
    <span v-if="vehicleName" class="min-w-0 truncate text-toned">{{ vehicleName }}</span>
    <span v-for="d in details" :key="d.icon" class="inline-flex min-w-0 items-center gap-1">
      <Icon :name="d.icon" class="size-3 shrink-0 text-dimmed" />
      <span v-if="d.srLabel" class="sr-only">{{ d.srLabel }} </span>
      <span class="truncate tabular-nums">{{ d.text }}</span>
    </span>
    <span
      v-if="metric"
      aria-hidden="true"
      :class="cn('inline-flex items-center gap-1 text-primary', props.metricClass)"
    >
      <Icon name="consumption" class="size-3 shrink-0" />
      <span class="tabular-nums">{{ metric }}</span>
    </span>
  </span>
</template>
