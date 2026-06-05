<script setup lang="ts">
import type { BaseTodo } from "@repo/validation";
import { useTimeAgo } from "@vueuse/core";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";
import { useGetVehicleInfo } from "@/lib/composables/useVehicles.ts";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { computed, ref } from "vue";

const props = defineProps<{
  todo: BaseTodo;
  showVehicleName?: boolean;
  collapsible?: boolean;
}>();

const { mutate: toggleTodo } = useTodoToggle();
const showDescription = ref(!props.collapsible);

const modalStore = useModalStore();
function openTodoDetails() {
  modalStore.onOpen("todoDetails", props.todo.id);
}

const { getVehicleName } = useGetVehicleInfo();

const isOverdue = computed(() => {
  if (props.todo.isCompleted) return false;
  return Boolean(props.todo.dueDate?.overdue || props.todo.dueOdometer?.overdue);
});

const dueDateAgo = computed(() => {
  if (!props.todo.dueDate?.date) return null;
  return useTimeAgo(new Date(props.todo.dueDate.date));
});

const odometerText = computed(() => {
  if (!props.todo.dueOdometer?.value) return null;
  const { overdue, remaining, unit } = props.todo.dueOdometer;
  return overdue ? `${remaining ? Math.abs(remaining) : "—"} ${unit} ago` : `in ${remaining} ${unit}`;
});
</script>

<template>
  <li
    class="hover:bg-elevated/50 flex gap-2.5 px-4 py-3 transition-colors"
    :class="cn(todo.isCompleted && 'text-muted-foreground')"
    data-testid="todoItem"
  >
    <UCheckbox
      @click.stop
      :default-value="todo.isCompleted"
      size="xl"
      @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
    />

    <div class="flex w-full min-w-0 flex-col gap-1">
      <!--              Title and Controls -->
      <div class="flex w-full items-center justify-between gap-2">
        <button
          type="button"
          @click="openTodoDetails()"
          class="hover:text-primary block w-fit truncate text-left text-sm font-medium"
          :class="cn(todo.isCompleted && 'completed')"
        >
          {{ todo.title }}
        </button>

        <div class="ml-auto flex items-center gap-2">
          <p v-if="showVehicleName" class="text-muted-foreground truncate text-xs">
            {{ getVehicleName(todo.vehicleId) }}
          </p>
          <UButton
            aria-label="Toggle description"
            :icon="AppIcons.chevronDown"
            @click="showDescription = !showDescription"
            :class="cn('transition duration-200', showDescription && 'rotate-180')"
            v-if="props.todo.description && props.collapsible"
            size="xs"
            variant="ghost"
            color="neutral"
            square
          />
        </div>
      </div>

      <div
        v-if="todo.description"
        class="grid transition-[grid-template-rows] duration-200 ease-out"
        :class="cn(showDescription ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')"
      >
        <div
          class="min-h-0 overflow-hidden transition-opacity duration-200"
          :class="cn(showDescription ? 'opacity-100' : 'opacity-0')"
        >
          <p class="text-muted-foreground text-sm" :aria-hidden="!showDescription">{{ todo.description }}</p>
        </div>
      </div>

      <div
        v-if="todo.dueOdometer || todo.dueDate"
        class="flex gap-3 text-xs leading-tight"
        :class="cn(isOverdue ? 'text-error font-medium' : 'text-muted-foreground')"
      >
        <div v-if="todo.dueDate" class="flex items-center gap-1.5">
          <Icon name="calendar" class="size-3 opacity-70" />
          <span class="truncate">{{ dueDateAgo }}</span>
        </div>
        <div v-if="todo.dueOdometer" class="flex items-center gap-1.5">
          <Icon name="odoDistance" class="size-3 opacity-70" />
          <span class="truncate">{{ odometerText }}</span>
        </div>
      </div>
    </div>
  </li>
</template>
