<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useTodoById } from "@/lib/queries/todos/todo-queries.ts";
import { computed } from "vue";
import { useTodoToggle } from "@/lib/queries/todos/todo-mutations.ts";
import ResponsiveModal from "@/components/ResponsiveModal.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "todoDetails");
const todoId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "todoDetails") modalStore.onClose();
}

const { mutateAsync: toggleTodo } = useTodoToggle();
const { data: todo, isLoading } = useTodoById(todoId);

const referenceDate = computed(() => todo.value?.completedData?.date ?? todo.value?.createdData?.date ?? undefined);

const dueDateFormatted = computed(() => {
  if (!todo.value?.dueDate?.date) return null;
  return new Date(todo.value.dueDate.date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
});

const dueOdometerText = computed(() => {
  const d = todo.value?.dueOdometer;
  if (!d) return null;
  if (todo.value?.isCompleted) return `${d.value.toLocaleString()} ${d.unit}`;
  return d.overdue ? `${Math.abs(Number(d.remaining))} ${d.unit} ago` : `in ${d.remaining} ${d.unit}`;
});

function handleEdit() {
  if (!todo.value) return;
  modalStore.onOpen("createTodo", todo.value.id);
}

function handleCompletedToggle(bool: boolean) {
  if (!todo.value) return;

  switch (bool) {
    case true:
      toggleTodo({ todoId: todo.value.id, complete: true });
      break;
    case false:
      toggleTodo({ todoId: todo.value.id, complete: false });
  }
}
</script>

<template>
  <ResponsiveModal
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Task"
    icon="todo"
    icon-type="todo"
    content-class="max-w-xl"
    :date="referenceDate"
    :vehicleId="todo?.vehicleId"
  >
    <template #actions>
      <UButton variant="ghost" color="neutral" :icon="AppIcons.edit" class="text-muted" square @click="handleEdit" />
    </template>

    <template #body>
      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
        <span class="text-muted-foreground text-sm">Loading details...</span>
      </div>

      <div v-else-if="todo" class="flex flex-col gap-4">
        <!-- Title + description -->
        <div class="flex flex-col gap-1">
          <h2 class="text-foreground text-lg leading-tight font-medium">{{ todo.title }}</h2>
          <p v-if="todo.description" class="text-toned text-sm leading-relaxed">
            {{ todo.description }}
          </p>
        </div>

        <!-- Due / Completed metric tiles -->

        <div v-if="!todo.isCompleted && (dueDateFormatted || dueOdometerText)" class="grid grid-cols-2 gap-2">
          <div
            v-if="dueDateFormatted"
            class="border-border flex flex-col gap-1 rounded-md border px-3 py-2.5"
            :class="todo.dueDate?.overdue && !todo.isCompleted && 'border-destructive/40 bg-destructive/5'"
          >
            <span
              class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
              :class="todo.dueDate?.overdue && !todo.isCompleted && 'text-destructive/80'"
            >
              <Icon name="calendar" size="sm" />
              Due date
            </span>
            <span
              class="text-foreground text-sm font-semibold tracking-tight"
              :class="todo.dueDate?.overdue && !todo.isCompleted && 'text-destructive'"
            >
              {{ dueDateFormatted }}
            </span>
          </div>

          <div
            v-if="dueOdometerText"
            class="border-border flex flex-col gap-1 rounded-md border px-3 py-2.5"
            :class="todo.dueOdometer?.overdue && !todo.isCompleted && 'border-destructive/40 bg-destructive/5'"
          >
            <span
              class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
              :class="todo.dueOdometer?.overdue && !todo.isCompleted && 'text-destructive/80'"
            >
              <Icon name="odoDistance" size="sm" />
              Due odometer
            </span>
            <span
              class="text-foreground text-sm font-semibold tracking-tight"
              :class="todo.dueOdometer?.overdue && !todo.isCompleted && 'text-destructive'"
            >
              {{ dueOdometerText }}
            </span>
          </div>
        </div>

        <!-- Logged by -->
      </div>
    </template>

    <template #footer>
      <UButton
        v-if="todo && !todo.isCompleted"
        :icon="AppIcons.check"
        label="Mark as completed"
        size="lg"
        loading-auto
        @click="handleCompletedToggle(true)"
      />
      <UButton
        v-else
        :icon="AppIcons.close"
        variant="outline"
        color="error"
        label="Undo completion"
        size="lg"
        loading-auto
        @click="handleCompletedToggle(false)"
      />
    </template>
  </ResponsiveModal>
</template>
