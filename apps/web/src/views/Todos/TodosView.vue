<script lang="ts" setup>
import Button from "@/components/ui/button/Button.vue";

import { useActiveTodos, useCompletedTodos } from "../../features/todos/queries/todo-queries";
import { useModalStore } from "@/stores/modal";
import TodoTable from "@/views/VehiclePage/VehicleTodos/components/TodoTable.vue";
import { computed, ref } from "vue";
import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import VehicleSelect from "../../components/vehicle-select/VehicleSelect.vue";
import { Spinner } from "@/components/ui/spinner";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import type { Todo } from "@repo/validation";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import Icon from "@/components/icons/Icon.vue";

const modalStore = useModalStore();

const activeTab = ref<"active" | "completed">("active");
const searchQuery = ref("");
const vehicleIdFilter = ref<string | undefined>(undefined);

const { data: activeTodos, isLoading: isLoadingActive } = useActiveTodos();
// This is the full-history page, so it opts out of the 3-month preview window.
const { data: completedTodos, isLoading: isLoadingCompleted } = useCompletedTodos({
  vehicleId: () => vehicleIdFilter.value,
  range: () => "all",
});
const tempVehicleIdFilter = ref<string | undefined>(undefined);

const filteredTodos = computed(() => {
  let todos: Todo[] = [];
  if (activeTab.value === "active") todos = activeTodos.value ?? [];
  else if (activeTab.value === "completed") todos = completedTodos.value ?? [];

  return todos.filter((todo) => {
    if (searchQuery.value) {
      const qr = searchQuery.value.toLowerCase();
      if (!todo.title?.toLowerCase().includes(qr) && !todo.description?.toLowerCase().includes(qr)) return false;
    }

    if (vehicleIdFilter.value) {
      if (todo.vehicleId !== vehicleIdFilter.value) return false;
    }

    return true;
  });
});

function clearAllFilters() {
  vehicleIdFilter.value = undefined;
  tempVehicleIdFilter.value = undefined;
  searchQuery.value = "";
}
</script>
<template>
  <MobileHeader title="Your Todos">
    <template #actions>
      <ResponsivePopover title="Filters">
        <template #trigger>
          <UChip :show="!!vehicleIdFilter" text="1" size="3xl">
            <UButton
              color="neutral"
              active-color="primary"
              :active="!!vehicleIdFilter"
              size="lg"
              variant="outline"
              square
              :icon="AppIcons.filter"
            />
          </UChip>
        </template>

        <template #content>
          <div class="gaps-sm flex flex-col md:w-sm">
            <VehicleSelect
              placeholder="Filter by vehicle"
              :value="vehicleIdFilter"
              @value-change="(value: string) => (vehicleIdFilter = value)"
            />
          </div>
        </template>

        <template #footer="{ close }">
          <Button
            variant="outline"
            @click="
              clearAllFilters();
              close();
            "
          >
            Clear filters
          </Button>
        </template>
      </ResponsivePopover>

      <UButton
        variant="outline"
        :leading-icon="AppIcons.plus"
        size="lg"
        square
        @click="modalStore.onOpen('createTodo')"
      />
    </template>
  </MobileHeader>

  <UContainer class="pt-4 sm:pt-6">
    <!-- Header -->
    <header class="mb-4 hidden justify-between gap-4 md:flex">
      <h1>Your Todos</h1>

      <UButton :icon="AppIcons.plus" label="Create To-do" @click="modalStore.onOpen('createTodo')" />
    </header>

    <!-- controls -->
    <div class="mb-4 flex w-full flex-col justify-between gap-4 md:flex-row">
      <!--      Type filters-->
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

      <div class="order-first flex items-center gap-2 md:order-last">
        <UInput
          :leading-icon="AppIcons.search"
          size="lg"
          v-model="searchQuery"
          type="text"
          class="w-full max-w-96"
          placeholder="Search..."
        />
        <ResponsivePopover title="Filters">
          <template #trigger>
            <UChip :show="!!vehicleIdFilter" text="1" size="3xl">
              <UButton
                variant="outline"
                color="neutral"
                active-color="primary"
                :active="!!vehicleIdFilter"
                size="lg"
                class="relative hidden md:flex"
                :leading-icon="AppIcons.filter"
                label="Filters"
              />
            </UChip>
          </template>

          <template #content>
            <div class="gaps-sm flex flex-col md:w-sm">
              <div>
                <VehicleSelect
                  placeholder="Filter by vehicle"
                  :value="vehicleIdFilter"
                  @value-change="(value: string) => (vehicleIdFilter = value)"
                />
              </div>
            </div>
          </template>

          <template #footer="{ close }">
            <Button
              variant="outline"
              type="button"
              @click="
                clearAllFilters();
                close();
              "
            >
              Clear filters
            </Button>
          </template>
        </ResponsivePopover>
      </div>
    </div>

    <div class="scrollbar-thin flex flex-1 flex-col md:overflow-y-auto">
      <template v-if="activeTab === 'active'">
        <div v-if="isLoadingActive" class="flex flex-col">
          <Spinner class="mx-auto my-10" />
        </div>

        <Empty v-else-if="!filteredTodos.length" class="">
          <EmptyHeader>
            <EmptyMedia variant="icon" class="bg-todo text-todo-foreground">
              <Icon name="todo" />
            </EmptyMedia>
            <EmptyTitle>No active todos found</EmptyTitle>
            <EmptyDescription> "Get started by creating a new todo!" </EmptyDescription>
          </EmptyHeader>
        </Empty>
        <TodoTable v-else :todos="filteredTodos" variant="normal" showVehicle />
      </template>

      <template v-if="activeTab === 'completed'">
        <div v-if="isLoadingCompleted" class="flex flex-col">
          <Spinner class="mx-auto my-10" />
        </div>

        <Empty v-else-if="!filteredTodos.length" class="">
          <EmptyHeader>
            <EmptyMedia variant="icon" class="bg-todo text-todo-foreground">
              <Icon name="todo" />
            </EmptyMedia>
            <EmptyTitle>No completed todos found</EmptyTitle>
            <EmptyDescription> "Get started by completing your first todo!" </EmptyDescription>
          </EmptyHeader>
        </Empty>

        <TodoTable v-else :todos="filteredTodos" variant="minimal" />
      </template>
    </div>
  </UContainer>
</template>
