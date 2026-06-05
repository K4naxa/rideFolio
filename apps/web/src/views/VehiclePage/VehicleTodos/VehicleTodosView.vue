<script setup lang="ts">
import { computed, ref } from "vue";
import { useModalStore } from "@/stores/modal";

import Icon from "@/components/icons/Icon.vue";
import TodoTable from "./components/TodoTable.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { useActiveTodos, useCompletedTodos } from "@/features/todos/queries/todo-queries.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import type { BaseTodo } from "@repo/validation";

const { currentVehicleId } = useCurrentVehicle();
const { data: activeTodos, isLoading } = useActiveTodos({ vehicleId: () => currentVehicleId.value });
const { data: completedTodos } = useCompletedTodos({ vehicleId: () => currentVehicleId.value });
const modalStore = useModalStore();

const activeTab = ref<"active" | "completed">("active");
const searchQuery = ref("");

const filteredTodos = computed(() => {
  let todos: BaseTodo[] = [];
  if (activeTab.value === "active") todos = activeTodos.value ?? [];
  else if (activeTab.value === "completed") todos = completedTodos.value ?? [];

  return todos.filter((todo) => {
    if (searchQuery.value) {
      const qr = searchQuery.value.toLowerCase();
      if (!todo.title?.toLowerCase().includes(qr) && !todo.description?.toLowerCase().includes(qr)) return false;
    }

    return true;
  });
});
</script>

<template>
  <div class="flex w-full flex-1 flex-col overflow-hidden">
    <div class="mb-6 flex flex-col content-center justify-between gap-3">
      <div class="flex w-full items-center justify-between gap-4">
        <UInput
          v-model="searchQuery"
          aria-label="search"
          type="text"
          :leading-icon="AppIcons.search"
          placeholder="Search todos..."
          class="w-full max-w-96"
        />
        <div class="flex content-center justify-evenly gap-4">
          <UButton class="flex-1 sm:w-auto" @click="modalStore.onOpen('createTodo')" aria-label="create to-do">
            <Icon name="plus" />
            <span class="hidden md:block">Create To-do</span>
          </UButton>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <UButton
          class="rounded-full"
          variant="outline"
          activeVariant="solid"
          color="neutral"
          activeColor="primary"
          :active="activeTab === 'active'"
          @click="activeTab = 'active'"
        >
          Active
        </UButton>
        <UButton
          class="rounded-full"
          variant="outline"
          activeVariant="solid"
          color="neutral"
          activeColor="primary"
          :active="activeTab === 'completed'"
          @click="activeTab = 'completed'"
        >
          Completed
        </UButton>
      </div>
    </div>

    <div class="relative">
      <!-- ── Loading skeletons ────────────────────────────────────── -->
      <div v-if="isLoading" class="flex flex-col">
        <Spinner class="mx-auto my-10" />
      </div>
      <!-- ── Empty state ──────────────────────────────────────────── -->
      <Empty v-if="!filteredTodos.length" class="">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-todo text-todo-foreground">
            <Icon name="todo" />
          </EmptyMedia>
          <EmptyTitle>No todos found</EmptyTitle>
          <EmptyDescription> "Get started by creating a new todo!" </EmptyDescription>
        </EmptyHeader>
      </Empty>

      <Transition name="fade">
        <template v-if="activeTab === 'active'">
          <TodoTable :todos="filteredTodos" />
        </template>

        <template v-else-if="activeTab === 'completed'">
          <TodoTable :todos="filteredTodos" />
        </template>
      </Transition>
    </div>
  </div>
</template>
