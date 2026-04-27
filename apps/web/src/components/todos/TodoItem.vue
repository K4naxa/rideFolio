<script setup lang="ts">
import type { BaseTodo } from "@repo/validation";
import { computed } from "vue";
import { useTimeAgo } from "@vueuse/core";

import { Label } from "@/components/ui/label";
import Icon from "@/components/icons/Icon.vue";
import { useTodoToggle } from "@/lib/queries/todos/todo-mutations.ts";
import { cn } from "@/lib/utils.ts";
import { useModalStore } from "@/stores/modal.ts";
import { useGetVehicleInfo } from "@/lib/composables/useVehicles.ts";

const props = defineProps<{
  todo: BaseTodo;
  showVehicle?: boolean;
  minimized?: boolean;
}>();

const { mutate: toggleTodo } = useTodoToggle();
const modalStore = useModalStore();

const { getVehicleName } = useGetVehicleInfo();

const isOverdue = computed(
  () => (props.todo.dueOdometer?.overdue || props.todo.dueDate?.overdue) && !props.todo.isCompleted,
);
const hasDueInfo = computed(() => props.todo.dueDate?.date || props.todo.dueOdometer?.value);

const dueDateAgo = computed(() => (props.todo.dueDate?.date ? useTimeAgo(new Date(props.todo.dueDate.date)) : null));

const odometerText = computed(() => {
  if (!props.todo.dueOdometer) return "";
  const { overdue, remaining, unit } = props.todo.dueOdometer;
  return overdue ? `${remaining ? Math.abs(remaining) : "N/A"} ${unit} ago` : `in ${remaining} ${unit}`;
});
</script>

<template>
  <div
    @click.prevent="modalStore.onOpen('todoDetails', todo.id)"
    class="bg-elevated/50 hover:bg-elevated group block rounded px-4 py-3"
  >
    <div class="flex w-full items-center justify-between gap-4">
      <span class="text-sm font-medium line-through" :class="cn(todo.isCompleted && 'completed', isOverdue)">
        {{ todo.title }}
      </span>
      <div class="ml-auto flex items-center gap-2">
        <span v-if="props.showVehicle" class="text-muted-foreground text-xs">
          {{ getVehicleName(todo.vehicleId) }}
        </span>
        <UCheckbox
          @click.stop
          :default-value="todo.isCompleted"
          size="xl"
          @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
        />
      </div>
    </div>
    <span class="text-muted text-sm" v-if="todo.description">{{ todo.description }}</span>
    <div v-if="hasDueInfo" class="mt-2 flex items-center gap-2 text-xs [&_svg]:size-4">
      <Label class="text-muted-foreground text-xs">Due: </Label>
      <UBadge v-if="todo.dueDate" variant="subtle" :color="todo.dueDate?.overdue ? 'error' : 'neutral'">
        <Icon name="calendar" /> {{ dueDateAgo }}
      </UBadge>
      <UBadge v-if="todo.dueOdometer" variant="subtle" :color="todo.dueOdometer?.overdue ? 'error' : 'neutral'">
        <Icon name="odoDistance" />
        {{ odometerText }}
      </UBadge>
    </div>
  </div>
</template>

<style scoped>
.line-through {
  text-decoration: none;
  position: relative;
}
.line-through::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background-color: currentColor;
  transform: scaleX(0);
  transition: transform 0.15s cubic-bezier(0.25, 0, 0.2, 1);
  transform-origin: left;
}
.line-through.completed::after {
  transform: scaleX(1);
}
</style>
