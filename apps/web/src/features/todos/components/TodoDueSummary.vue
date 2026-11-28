<script setup lang="ts">
import { computed } from "vue";
import type { Todo } from "@repo/validation";
import { cn } from "@/lib/utils.ts";
import AppFilterChip from "@/components/app/toolbar/AppFilterChip.vue";
import AppFilterChipRow from "@/components/app/toolbar/AppFilterChipRow.vue";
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
  <AppFilterChipRow label="Filter by due status">
    <AppFilterChip
      v-for="bucket in buckets"
      :key="bucket.value"
      :label="bucket.label"
      :count="bucket.count"
      :pressed="bucket.active"
      :muted="!bucket.count"
      :title="HINT[bucket.value]"
      @toggle="filters.toggleDue(bucket.value)"
    >
      <template #leading>
        <span
          aria-hidden="true"
          :class="cn('size-2 shrink-0 rounded-full', DOT[bucket.value], !bucket.count && 'opacity-40')"
        />
      </template>
    </AppFilterChip>
  </AppFilterChipRow>
</template>
