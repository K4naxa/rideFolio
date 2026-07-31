<script setup lang="ts">
import { computed } from "vue";
import type { Todo } from "@repo/validation";
import { useActiveTodos } from "@/features/todos/queries/todo-queries.ts";
import { useModalStore } from "@/stores/modal.ts";
import { cn } from "@/lib/utils.ts";
import {
  DUE_SOON_DAYS,
  DUE_SOON_DISTANCE,
  remainingDistance,
  summarizeTodoDue,
  type TodoDueBucket,
} from "@/features/todos/todoDueBuckets.ts";
import {
  formatOdometerDue,
  getPrimaryDue,
} from "@/features/todos/composables/useTodoDueFormatting.ts";
import TodoFilterControls from "@/features/todos/components/TodoFilterControls.vue";
import type { TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

const props = defineProps<{
  /** Shared with the mobile filter drawer and the list — see useTodoFilters. */
  filters: TodoFilters;
  /** Scope the summary to one vehicle; omit for every vehicle. */
  vehicleId?: string;
  /** Page-level filters rendered in the `filters` slot, counted into Clear. */
  extraActiveCount?: number;
}>();

/** Cleared alongside the due filters — the page owns whatever is in the slot. */
const emit = defineEmits<{ clear: [] }>();

const canClear = computed(() => props.filters.isFiltered || Boolean(props.extraActiveCount));

function clearAll() {
  props.filters.clear();
  emit("clear");
}

// Same cached query the list reads, so the rail costs no extra request. It deliberately
// ignores the search box and the filters: this column is the denominator the filters are
// chosen against, and a breakdown that collapsed as you filtered would tell you nothing.
const { data: todos } = useActiveTodos({ vehicleId: () => props.vehicleId });
const openTodos = computed<Todo[]>(() => todos.value ?? []);

const summary = computed(() => summarizeTodoDue(openTodos.value));

const BUCKETS: {
  value: TodoDueBucket;
  label: string;
  color: "error" | "warning" | "primary" | "neutral";
}[] = [
  { value: "overdue", label: "Overdue", color: "error" },
  { value: "soon", label: "Due soon", color: "warning" },
  { value: "later", label: "Due later", color: "primary" },
  { value: "none", label: "No due info", color: "neutral" },
];

const breakdown = computed(() =>
  BUCKETS.map((bucket) => ({ ...bucket, count: summary.value[bucket.value] })),
);

// An empty scope still draws four empty bars rather than collapsing the section: the rail
// is a fixed frame of reference, and swapping it for a one-line message moves everything
// below it every time the vehicle filter changes.
const barMax = computed(() => Math.max(summary.value.total, 1));

/**
 * How much road is left before each odometer deadline — the answer the list can't give at
 * a glance because it is ordered by date. Overdue distances sort first, since a negative
 * runway is the most urgent number on the screen.
 *
 * Every line is a distance, which is the whole point of the section. The one exception is
 * a todo whose calendar date has already passed: no amount of remaining distance matters
 * once the deadline is behind you, so that line says so instead.
 */
const runway = computed(() =>
  openTodos.value
    .filter((todo) => remainingDistance(todo) !== null)
    .sort((a, b) => remainingDistance(a)! - remainingDistance(b)!)
    .slice(0, 4)
    .map((todo) => ({
      todo,
      text: todo.dueDate?.overdue
        ? getPrimaryDue(todo)!.label
        : formatOdometerDue(todo.dueOdometer),
      overdue: Boolean(todo.dueDate?.overdue || todo.dueOdometer?.overdue),
    })),
);

const modalStore = useModalStore();
function openTodo(todoId: string) {
  modalStore.onOpen("todoDetails", todoId);
}
</script>

<template>
  <!--
    Desktop-only companion column. It sticks below the app header and the vehicle
    nav, hence the two custom properties in `--rail-top`.

    Both fall back to 0px: a page outside the vehicle layout has no nav to clear, and
    without the fallback that missing var would make `--rail-top` invalid at computed-value
    time — which silently drops both the sticky offset and the height, leaving the rail as
    tall as its content.
  -->
  <aside
    class="[--rail-top:calc(var(--header-height,0px)+var(--vehicle-nav-height,0px))] p-4 hidden lg:block lg:self-start sticky top-(--rail-top) h-[calc(100svh-var(--rail-top))] overflow-y-auto overscroll-contain rounded-none border-l space-y-6"
  >
    <!-- ── Due breakdown ─────────────────────────────────────────── -->
    <section class="space-y-3">
      <AppSectionHeader>Due</AppSectionHeader>

      <div
        v-for="bucket in breakdown"
        :key="bucket.value"
        class="grid grid-cols-[5rem_1fr_1.5rem] items-center gap-2"
      >
        <AppMonoLabel :tone="bucket.count ? 'muted' : 'dimmed'">
          {{ bucket.label }}
        </AppMonoLabel>
        <UProgress
          :model-value="bucket.count"
          :max="barMax"
          :color="bucket.color"
          size="sm"
          :aria-label="`${bucket.label}: ${bucket.count} of ${summary.total}`"
        />
        <span
          :class="
            cn(
              'text-right font-mono text-xs tabular-nums',
              bucket.count ? 'text-highlighted' : 'text-dimmed',
            )
          "
        >
          {{ bucket.count }}
        </span>
      </div>

      <p class="text-dimmed text-2xs">
        Soon means within {{ DUE_SOON_DAYS }} days or
        {{ DUE_SOON_DISTANCE.toLocaleString() }} units.
      </p>
    </section>

    <!-- ── Odometer runway ───────────────────────────────────────── -->
    <section class="space-y-2">
      <AppSectionHeader>Odometer runway</AppSectionHeader>

      <p v-if="runway.length === 0" class="text-dimmed text-sm">
        No todos with an odometer deadline.
      </p>

      <ul v-else class="space-y-2">
        <li v-for="item in runway" :key="item.todo.id">
          <button
            type="button"
            class="flex w-full items-baseline justify-between gap-3 text-left"
            @click="openTodo(item.todo.id)"
          >
            <span class="truncate text-sm">{{ item.todo.title }}</span>
            <AppMonoLabel :class="cn('shrink-0', item.overdue && 'text-error')">
              {{ item.text }}
            </AppMonoLabel>
          </button>
        </li>
      </ul>
    </section>

    <!-- ── Filters ───────────────────────────────────────────────── -->
    <section class="space-y-3">
      <AppSectionHeader>
        Filters
        <template #actions>
          <!-- Clears the slot's filters too — the vehicle picker has no reset of its own. -->
          <UButton
            v-if="canClear"
            label="Clear"
            variant="ghost"
            color="neutral"
            size="xs"
            class="mono-label uppercase text-2xs"
            @click="clearAll"
          />
        </template>
      </AppSectionHeader>

      <!-- Page-specific filters (the all-vehicles page puts its vehicle picker here). -->
      <slot name="filters" />

      <TodoFilterControls :filters="filters" />
    </section>
  </aside>
</template>
