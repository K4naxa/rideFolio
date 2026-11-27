<script setup lang="ts">
import { computed } from "vue";
import type { Todo } from "@repo/validation";
import { cn } from "@/lib/utils.ts";
import { useActiveTodos } from "@/features/todos/queries/todo-queries.ts";
import {
  DUE_SOON_DAYS,
  DUE_SOON_DISTANCE,
  summarizeTodoDue,
  type TodoDueBucket,
} from "@/features/todos/todoDueBuckets.ts";
import { TODO_DUE_FILTERS, type TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

/**
 * The due breakdown and the due filters in one control, which is what the old side rail
 * split across two of its sections. Each bucket shows how many open to-dos it holds and
 * toggles that bucket as a filter.
 *
 * One row of compact chips under the search box at every width: on phones it scrolls
 * sideways, so filtering is one tap instead of a sheet.
 *
 * The counts come from the same cached query the list reads and deliberately ignore the
 * search box and the filters themselves: this is the denominator the filters are chosen
 * against, and counts that collapsed as you filtered would tell you nothing.
 */
const props = defineProps<{
  filters: TodoFilters;
  /** Scope the counts to one vehicle; omit for every vehicle. */
  vehicleId?: string;
}>();

const { data: todos } = useActiveTodos({ vehicleId: () => props.vehicleId });
const summary = computed(() => summarizeTodoDue((todos.value ?? []) as Todo[]));

// Semantic status colours, not the accent: overdue is an error, soon a warning, later fine.
const DOT: Record<TodoDueBucket, string> = {
  overdue: "bg-error",
  soon: "bg-warning",
  later: "bg-success",
  none: "bg-(--ui-text-dimmed)",
};

const HINT: Partial<Record<TodoDueBucket, string>> = {
  soon: `Within ${DUE_SOON_DAYS} days or ${DUE_SOON_DISTANCE.toLocaleString()} units`,
};

const buckets = computed(() =>
  TODO_DUE_FILTERS.map((option) => ({
    ...option,
    count: summary.value[option.value],
    active: props.filters.isActive(option.value),
  })),
);
</script>

<template>
  <div
    role="group"
    aria-label="Filter by due status"
    class="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
  >
    <button
      v-for="bucket in buckets"
      :key="bucket.value"
      type="button"
      :aria-pressed="bucket.active"
      :aria-label="`${bucket.label}: ${bucket.count}`"
      :title="HINT[bucket.value]"
      :class="
        cn(
          'group/tile flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors outline-none',
          'focus-visible:ring-primary/50 focus-visible:ring-2',
          bucket.active
            ? 'border-primary/60 bg-primary/10 text-highlighted'
            : 'border-default bg-default text-default hover:bg-elevated/60',
        )
      "
      @click="filters.toggleDue(bucket.value)"
    >
      <span class="flex items-center gap-2">
        <span aria-hidden="true" :class="cn('size-2 shrink-0 rounded-full', DOT[bucket.value], !bucket.count && 'opacity-40')" />
        <span :class="cn('whitespace-nowrap', !bucket.count && !bucket.active && 'text-muted')">{{ bucket.label }}</span>
      </span>
      <span :class="cn('mono-data text-sm', !bucket.count && 'text-dimmed')">{{ bucket.count }}</span>
    </button>
  </div>
</template>
