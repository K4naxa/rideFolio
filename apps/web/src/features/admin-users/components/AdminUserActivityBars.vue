<script setup lang="ts">
/**
 * Twelve weekly bars, oldest left. Plain divs, not a chart: there is no axis to
 * scale and nothing to scrub. Empty weeks keep a 2px stub so the twelve slots
 * still read as a rhythm on a quiet account.
 */
import { computed } from "vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{ weeks: number[] }>();

const max = computed(() => Math.max(1, ...props.weeks));
const total = computed(() => props.weeks.reduce((a, b) => a + b, 0));

function weekLabel(index: number, logs: number) {
  const ago = props.weeks.length - 1 - index;
  const when = ago === 0 ? "Past 7 days" : ago === 1 ? "1 week ago" : `${ago} weeks ago`;
  return `${when}: ${logs} ${logs === 1 ? "log" : "logs"}`;
}
</script>

<template>
  <div
    role="img"
    :aria-label="`${total} refills and services over the last ${weeks.length} weeks, most recent on the right`"
    class="flex h-12 items-end gap-1.5"
  >
    <div v-for="(logs, i) in weeks" :key="i" :title="weekLabel(i, logs)" class="flex h-full flex-1 items-end">
      <div
        :class="
          cn(
            'w-full rounded-sm',
            !logs && 'h-0.5 bg-accented',
            logs && (i === weeks.length - 1 ? 'bg-primary' : 'bg-primary/35'),
          )
        "
        :style="logs ? { height: `${Math.max(8, Math.round((logs / max) * 100))}%` } : undefined"
      />
    </div>
  </div>
</template>
