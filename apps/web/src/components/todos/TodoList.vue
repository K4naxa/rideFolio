<script setup lang="ts">
import type { BaseTodo } from "@repo/validation";
import { useTodoToggle } from "@/lib/queries/todos/todo-mutations.ts";
import { computed, useTemplateRef } from "vue";
import Icon from "@/components/icons/Icon.vue";
import { useTimeAgo } from "@vueuse/core";
import { cn } from "@/lib/utils.ts";
import { useModalStore } from "@/stores/modal.ts";
import { useGetVehicleInfo } from "@/lib/composables/useVehicles.ts";
import { useScrollShadow } from "@nuxt/ui/composables";

const props = withDefaults(
  defineProps<{
    todos: BaseTodo[];
    maxItems?: number;
  }>(),
  {
    maxItems: 10,
  },
);

const modalStore = useModalStore();
function openTodoDetails(todo: BaseTodo) {
  modalStore.onOpen("todoDetails", todo.id);
}

const { mutate: toggleTodo } = useTodoToggle();
const { getVehicleName } = useGetVehicleInfo();

const wrapperEl = useTemplateRef("wrapper");
const { style } = useScrollShadow(wrapperEl);

function isOverdue(todo: BaseTodo) {
  if (todo.isCompleted) return false;
  return Boolean(todo.dueDate?.overdue || todo.dueOdometer?.overdue);
}

const groups = computed(() => {
  const overdue: BaseTodo[] = [];
  const upcoming: BaseTodo[] = [];
  for (const todo of props.todos) {
    if (isOverdue(todo)) overdue.push(todo);
    else upcoming.push(todo);
  }
  const result: { key: string; label: string; tone: "overdue" | "default"; items: BaseTodo[] }[] = [];
  if (overdue.length) result.push({ key: "overdue", label: "Overdue", tone: "overdue", items: overdue });
  if (upcoming.length)
    result.push({
      key: "upcoming",
      label: overdue.length ? "Upcoming" : "All to-dos",
      tone: "default",
      items: upcoming,
    });
  return result;
});

const showGroupLabels = computed(() => groups.value.length > 1);

function dueDateAgo(todo: BaseTodo) {
  if (!todo.dueDate?.date) return null;
  return useTimeAgo(new Date(todo.dueDate.date));
}

function odometerText(todo: BaseTodo) {
  if (!todo.dueOdometer?.value) return null;
  const { overdue, remaining, unit } = todo.dueOdometer;
  return overdue ? `${remaining ? Math.abs(remaining) : "—"} ${unit} ago` : `in ${remaining} ${unit}`;
}

type DuePrimary = "date" | "odometer" | null;
function primaryDue(todo: BaseTodo): DuePrimary {
  const hasDate = Boolean(todo.dueDate?.date);
  const hasOdo = Boolean(todo.dueOdometer?.value);
  if (!hasDate && !hasOdo) return null;
  if (todo.dueDate?.overdue && !todo.dueOdometer?.overdue) return "date";
  if (todo.dueOdometer?.overdue && !todo.dueDate?.overdue) return "odometer";
  return hasDate ? "date" : "odometer";
}
</script>

<template>
  <div class="flex flex-1">
    <div ref="wrapper" class="scrollbar-thin flex flex-1 flex-col overflow-y-auto" :style="style">
      <template v-for="group in groups" :key="group.key">
        <div
          v-if="showGroupLabels"
          class="border-border flex items-center justify-between gap-2 border-b px-3 py-1 text-[10px] font-medium tracking-[0.08em] uppercase"
          :class="
            cn(group.tone === 'overdue' ? 'text-error bg-error/5 border-error/15' : 'text-muted-foreground bg-muted/10')
          "
        >
          <span>{{ group.label }}</span>
          <span class="tabular-nums opacity-70">{{ group.items.length }}</span>
        </div>

        <ul class="divide-border divide-y">
          <TransitionGroup name="list">
            <li
              v-for="todo in group.items"
              :key="todo.id"
              class="hover:bg-elevated/50 grid grid-cols-[2.25rem_1fr_minmax(0,7rem)] items-center gap-3 px-3 py-2 transition-colors"
              :class="cn(todo.isCompleted && 'text-muted-foreground')"
            >
              <UCheckbox
                @click.stop
                :default-value="todo.isCompleted"
                size="xl"
                @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
              />

              <div class="min-w-0">
                <button
                  type="button"
                  @click="openTodoDetails(todo)"
                  class="hover:text-primary block w-fit truncate text-left text-sm font-medium line-through"
                  :class="cn(todo.isCompleted && 'completed')"
                >
                  {{ todo.title }}
                </button>
                <p v-if="getVehicleName(todo.vehicleId)" class="text-muted-foreground mt-0.5 truncate text-xs">
                  {{ getVehicleName(todo.vehicleId) }}
                </p>
              </div>

              <div
                class="flex items-center justify-end gap-1.5 text-xs leading-tight tabular-nums"
                :class="cn(isOverdue(todo) ? 'text-error font-medium' : 'text-muted-foreground')"
              >
                <template v-if="primaryDue(todo) === 'date'">
                  <span v-if="isOverdue(todo)" class="bg-error size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                  <Icon name="calendar" class="size-3 opacity-70" />
                  <span class="truncate">{{ dueDateAgo(todo) }}</span>
                </template>
                <template v-else-if="primaryDue(todo) === 'odometer'">
                  <span v-if="isOverdue(todo)" class="bg-error size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                  <Icon name="odoDistance" class="size-3 opacity-70" />
                  <span class="truncate">{{ odometerText(todo) }}</span>
                </template>
                <span v-else class="text-muted-foreground/60">—</span>
              </div>
            </li>
          </TransitionGroup>
        </ul>
      </template>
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
