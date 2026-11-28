<script setup lang="ts">
import type { Todo } from "@repo/validation";
import type { DropdownMenuItem } from "@nuxt/ui";
import { computed, ref } from "vue";
import { useTodoDelete, useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { cn } from "@/lib/utils.ts";
import { useRouter } from "vue-router";
import { useTodoDueFormatting } from "@/features/todos/composables/useTodoDueFormatting.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";
import Icon from "@/components/icons/Icon.vue";

const props = defineProps<{
  todo: Todo;
}>();

const isOpen = ref(false);
function closeMenu() {
  isOpen.value = false;
}

const isMobile = useIsMobile();
const router = useRouter();

const { mutateAsync: toggleTodo } = useTodoToggle();
const isCompleted = computed(() => props.todo.isCompleted);

const menuOptions = computed<DropdownMenuItem[]>(() => [
  {
    label: !isCompleted.value ? "Mark done" : "Mark not done",
    icon: !isCompleted.value ? AppIcons.check : AppIcons.close,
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
      void router.push({ name: "TodoEdit", params: { id: props.todo.id } });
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
    <!--
      Revealed on row hover or focus where there is a mouse, so a long list isn't a column
      of dots. Touch screens have no hover, so `pointer-fine` keeps it visible there.
    -->
    <UButton
      :icon="AppIcons.dotsHorizontal"
      variant="ghost"
      color="neutral"
      size="sm"
      aria-label="To-do actions"
      class="text-dimmed pointer-fine:opacity-0 pointer-fine:group-hover/todo:opacity-100 pointer-fine:group-focus-within/todo:opacity-100 data-[state=open]:opacity-100 transition-opacity"
    />
  </UDropdownMenu>

  <UDrawer
    v-else
    v-model:open="isOpen"
    :title="todo.title"
    handle-only
    :ui="{
      body: 'flex flex-col gap-2',
      footer: 'border-0 pt-0',
      title: 'border-b pb-4 -mx-4 px-4',
    }"
  >
    <UButton
      :icon="AppIcons.dotsHorizontal"
      variant="ghost"
      color="neutral"
      aria-label="To-do actions"
      class="text-dimmed"
    />

    <template #title>
      <div class="flex gap-4">
        <span
          :class="cn('grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-toned')"
        >
          <Icon name="todo" class="size-4.5" />
        </span>
        <div class="w-full">
          <span class="block truncate text-base leading-tight font-semibold">{{ todo.title }}</span>
          <span class="flex items-center gap-3">
            <AppMonoLabel><span class="text-muted">Todo</span> · {{ vehicleName }}</AppMonoLabel>
            <AppMonoLabel
              v-if="primaryDue"
              :class="cn('ml-auto', primaryDue.overdue && 'text-error')"
            >
              {{ primaryDue.label }}
            </AppMonoLabel>
          </span>
        </div>
      </div>
    </template>

    <template #body>
      <AppMenuList>
        <AppMenuRow
          v-for="option in menuOptions.filter((o) => o.type !== 'separator')"
          :key="option.label"
          variant="action"
          :label="option.label!"
          :icon="option.icon"
          :icon-class="option.iconClass"
          :class="option.class"
          @click="option.onSelect?.($event)"
        />
      </AppMenuList>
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
