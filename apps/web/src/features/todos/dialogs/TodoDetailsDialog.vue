<script setup lang="ts">
import { computed } from "vue";
import { useModalStore } from "@/stores/modal.ts";
import { useRouter } from "vue-router";
import { useTodoToggle } from "../queries/todo-mutations.ts";
import { useTodoById } from "../queries/todo-queries.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";
import AppFieldChip from "@/components/app/AppFieldChip.vue";
import { formatDate } from "@/lib/utils/date.ts";

const modalStore = useModalStore();
const router = useRouter();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "todoDetails");
const todoId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "todoDetails") modalStore.onClose();
}

const { mutateAsync: toggleTodo } = useTodoToggle();
const { data: todo, isLoading } = useTodoById(todoId);

const { name: vehicleName } = useVehicleDisplay(() => todo.value?.vehicleId);

const dueDateFormatted = computed(() => {
  if (!todo.value?.dueDate?.date) return null;

  return formatDate(todo.value.dueDate.date);
});

const dueOdometerText = computed(() => {
  const d = todo.value?.dueOdometer;
  if (!d) return null;
  if (todo.value?.isCompleted) return `${d.value?.toLocaleString() ?? "N/A"} ${d.unit}`;
  return d.overdue ? `${Math.abs(Number(d.remaining))} ${d.unit} ago` : `in ${d.remaining} ${d.unit}`;
});

function handleEdit() {
  if (!todo.value) return;
  // Close the details sheet first: the edit form is a route now, and leaving
  // this one open would stack a dialog behind it.
  modalStore.onClose();
  void router.push({ name: "TodoEdit", params: { id: todo.value.id } });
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
  <ResponsiveDetails :open="isOpen" @update:open="handleOpenChange" content-class="max-w-lg" title="To-do task">
    <template #header>
      <div class="flex min-w-0 items-center gap-2.5">
        <UBadge size="lg" label="To-do" class="bg-todo/10 text-todo">
          <template #leading>
            <Icon name="todo" class="size-4" />
          </template>
          To-do
        </UBadge>

        <span class="truncate text-sm">{{ vehicleName }}</span>
      </div>
    </template>

    <template #actions>
      <UButton
        variant="ghost"
        color="error"
        size="sm"
        :icon="AppIcons.trash"
        :disabled="!todo"
        class="text-muted"
        square
      />
      <UButton
        variant="ghost"
        color="neutral"
        size="sm"
        :icon="AppIcons.edit"
        :disabled="!todo"
        class="text-muted"
        name="Edit to-do"
        aria-label="Edit to-do"
        square
        @click="handleEdit"
      />
    </template>

    <template #body>
      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div class="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span class="text-sm text-muted">Loading details...</span>
      </div>

      <div v-else-if="todo" class="flex flex-col gap-4">
        <!-- Title + description -->
        <div class="flex flex-col gap-1">
          <h2 class="text-lg leading-tight font-medium text-default">{{ todo.title }}</h2>
          <p v-if="todo.description" class="text-sm leading-relaxed text-toned">
            {{ todo.description }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2.5">
          <!-- Due / Completed metric tiles -->
          <AppFieldChip
            v-if="todo.dueDate"
            label="Due date"
            readonly
            placeholder="no due date"
            :tone="todo.dueDate?.overdue ? 'error' : 'default'"
            :value="dueDateFormatted"
            :icon="AppIcons.calendar"
            icon-tone="error"
          />
          <AppFieldChip
            v-if="todo.dueOdometer"
            label="Due odometer"
            readonly
            placeholder="no due odometer"
            :value="dueOdometerText"
            :tone="todo.dueOdometer?.overdue ? 'error' : 'default'"
            :icon="AppIcons.consumption"
            icon-tone="error"
          />
        </div>

        <!-- Logged by -->
      </div>
    </template>

    <template #footer>
      <UButton
        v-if="todo && !todo.isCompleted"
        label="Mark as completed"
        color="primary"
        class="lg:ml-auto"
        variant="subtle"
        size="lg"
        loading-auto
        @click="handleCompletedToggle(true)"
      />
      <UButton
        v-else
        variant="soft"
        color="neutral"
        label="Mark as not completed"
        size="lg"
        class="ml-auto"
        loading-auto
        @click="handleCompletedToggle(false)"
      />
    </template>
  </ResponsiveDetails>
</template>
