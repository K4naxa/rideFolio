<script setup lang="ts">
import type { Todo } from "@repo/validation";

import { computed } from "vue";
import TodoRow from "@/features/todos/components/TodoRow.vue";
import TodoCompletedRow from "@/features/todos/components/TodoCompletedRow.vue";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay.ts";
import { cn } from "@/lib/utils.ts";
import { todoColumn, todoRowGrid } from "@/features/todos/todoRowGrid.ts";

const props = withDefaults(
  defineProps<{
    todos: Todo[];
    /**
     * Which row renders. Open and completed rows share only the checkbox, so
     * they are separate components rather than one forked template.
     */
    variant?: "open" | "completed";
    /** Cross-vehicle lists need the owner on each row; a vehicle page does not. */
    showVehicle?: boolean;
  }>(),
  { variant: "open", showVehicle: false },
);

const row = computed(() => (props.variant === "completed" ? TodoCompletedRow : TodoRow));

// Resolved once for the whole list — `useVehicleDisplay` can't be called per row.
const { getVehicleName } = useVehicleLookup();
const rows = computed(() =>
  props.todos.map((todo) => ({
    todo,
    vehicleName: props.showVehicle ? getVehicleName(todo.vehicleId) : undefined,
  })),
);
</script>

<template>
  <ul class="scrollbar-thin h-full min-h-0 w-full overflow-auto">
    <!-- Desktop column headings, on the rows' own grid. Hidden from assistive tech: every
         value in a row already carries its own label ("Due 21 Dec 2026"). -->
    <li
      v-if="rows.length"
      aria-hidden="true"
      :class="cn('hidden bg-elevated/40 py-2 ps-4 pe-2', todoRowGrid(showVehicle))"
    >
      <span :class="cn('mono-label', todoColumn('title', showVehicle))">
        {{ variant === "completed" ? "Completed" : "To-do" }}
      </span>
      <span v-if="showVehicle" :class="cn('mono-label', todoColumn('vehicle', showVehicle))">Vehicle</span>
      <span :class="cn('mono-label', todoColumn('date', showVehicle))">
        {{ variant === "completed" ? "Done on" : "Due date" }}
      </span>
      <span v-if="variant !== 'completed'" :class="cn('mono-label', todoColumn('odometer', showVehicle))">
        Due odometer
      </span>
    </li>

    <TransitionGroup name="list">
      <component
        :is="row"
        v-for="{ todo, vehicleName } in rows"
        :key="todo.id"
        :todo="todo"
        :vehicle-name="vehicleName"
        :show-vehicle="showVehicle"
      />
    </TransitionGroup>
  </ul>
</template>
