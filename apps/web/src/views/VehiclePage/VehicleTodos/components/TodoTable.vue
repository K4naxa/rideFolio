<script setup lang="ts">
import type { BaseTodo } from "@repo/validation";

import TodoItem from "../../../../features/todos/components/TodoItem.vue";

interface TodoTableProps {
  todos: BaseTodo[];
  showVehicle?: boolean;
}
const props = defineProps<TodoTableProps>();
</script>
<template>
  <div class="scrollbar-thin h-full min-h-0 w-full min-w-0 flex-1 space-y-4 overflow-auto" key="scrollArea">
    <!-- Table Body -->
    <TransitionGroup name="list">
      <TodoItem
        v-for="todo in props.todos"
        :key="todo.id"
        :todo="todo"
        :showVehicleName="props.showVehicle"
        class="bg-elevated/50 hover:bg-elevated/75 rounded border"
      />
    </TransitionGroup>
  </div>
</template>
