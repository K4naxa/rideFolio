<script setup lang="ts">
import type { Todo } from "@repo/validation";
import type { DropdownMenuItem } from "@nuxt/ui";
import { computed, ref } from "vue";
import { useTodoDelete, useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { cn } from "@/lib/utils.ts";
import { useModalStore } from "@/stores/modal.ts";
import { useTodoDueFormatting } from "@/features/todos/composables/useTodoDueFormatting.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";

const props = defineProps<{
  todo: Todo;
}>();

const isOpen = ref(false);
function closeMenu() {
  isOpen.value = false;
}

const isMobile = useIsMobile();
const modalStore = useModalStore();

const { mutateAsync: toggleTodo } = useTodoToggle();
const isCompleted = computed(() => props.todo.isCompleted);

const menuOptions = computed<DropdownMenuItem[]>(() => [
  {
    label: !isCompleted.value ? "Mark done" : "Mark not done",
    icon: !isCompleted.value ? AppIcons.check : "i-lucide-x",
    iconClass: cn(!isCompleted.value ? "text-success bg-success/10" : "text-error bg-error/10"),
    onSelect: () => {
      toggleTodo({ todoId: props.todo.id, complete: !isCompleted.value });
      closeMenu();
    },
  },
  {
    label: "Edit todo",
    icon: AppIcons.edit,
    iconClass: "text-toned bg-primary/10",
    onSelect: () => {
      modalStore.onOpen("createTodo", props.todo.id);
      closeMenu();
    },
  },
  {
    type: "separator" as const,
  },
  {
    label: "Delete todo",
    icon: AppIcons.trash,
    iconClass: "text-error bg-error/10",
    class: "text-error",
    onSelect: () => {
      isDeleteModalOpen.value = true;
    },
  },
]);

const { primaryDue } = useTodoDueFormatting(props.todo);
const { name: vehicleName } = useVehicleDisplay(props.todo.vehicleId);

const { mutateAsync: deleteTodo } = useTodoDelete();
const isDeleteModalOpen = ref<boolean>(false);
async function handleConfirmDelete() {
  await deleteTodo({ todoId: props.todo.id, vehicleId: props.todo.vehicleId });
}
</script>

<template>
  <UDropdownMenu
    v-if="!isMobile"
    :items="menuOptions"
    v-model:open="isOpen"
    :ui="{
      label: 'items-center',
      itemLeadingIcon: 'size-4 items-center mr-2',
      item: 'items-center',
    }"
  >
    <UButton :icon="AppIcons.dotsHorizontal" variant="ghost" color="info" />
  </UDropdownMenu>

  <UDrawer v-else v-model:open="isOpen" :ui="{ footer: 'border-0 pt-0' }">
    <UButton :icon="AppIcons.dotsHorizontal" variant="ghost" color="info" />

    <template #header>
      <header class="w-full">
        <!--        Small text -->
        <div class="flex gap-3 items-center justify-between">
          <div class="flex items-center justify-end">
            <AppMonoLabel> <span class="text-muted">Todo</span> · {{ vehicleName }} </AppMonoLabel>
          </div>
          <AppMonoLabel
            v-if="primaryDue"
            :class="cn(primaryDue.overdue && 'text-error', 'ml-auto')"
          >
            {{ primaryDue.label }}
          </AppMonoLabel>
        </div>

        <!--        Title -->
        <span class="text-base font-bold leading-tight truncate">
          {{ todo.title }}
        </span>
      </header>
    </template>

    <template #body>
      <ul>
        <li
          v-for="option in menuOptions.filter((o) => o.type !== 'separator')"
          class="flex gap-4 items-center group py-3"
          @click="option.onSelect?.($event)"
          :key="option.label"
        >
          <div class="grid p-2 shrink-0 place-items-center rounded-lg" :class="option.iconClass">
            <UIcon :name="option.icon" class="size-4.5" />
          </div>
          <span class="font-medium text-sm" :class="option.class">
            {{ option.label }}
          </span>
        </li>
      </ul>
    </template>
    <template #footer>
      <UButton
        label="Cancel"
        variant="subtle"
        size="xl"
        class="justify-center"
        @click="closeMenu"
      />
    </template>
  </UDrawer>

  <AlertDialog
    v-model:open="isDeleteModalOpen"
    :onConfirm="handleConfirmDelete"
    title="Delete Todo"
    confirmText="Delete"
    confirmColor="error"
  >
    <p>Are you sure you want to delete this todo? This action cannot be undone.</p>
  </AlertDialog>
</template>

<style scoped></style>
