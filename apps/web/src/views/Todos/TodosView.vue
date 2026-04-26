<script lang="ts" setup>
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";

import Input from "@/components/ui/input/Input.vue";
import MainContentWrapper from "@/Layouts/MainContentWrapper.vue";
import { useTodosAll } from "@/lib/queries/todos/todo-queries";
import { useModalStore } from "@/stores/modal";
import TodoTable from "@/views/VehiclePage/VehicleTodos/components/TodoTable.vue";
import { computed } from "vue";
import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import VehicleSelect from "@/components/forms/VehicleSelect.vue";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { useFilters } from "@/lib/composables/useFilters.ts";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";

const modalStore = useModalStore();

const { data: todos, isLoading } = useTodosAll();

const TYPE_FILTERS = [
  { type: "pending", label: "Pending" },
  { type: "completed", label: "Completed" },
];
type TodoFilterType = (typeof TYPE_FILTERS)[number]["type"];

const {
  vehicleIdFilter,
  searchQuery,
  activeTypes,
  allTypesActive,
  isTypeActive,
  toggleType,
  hasActiveFilters,
  clearAllFilters,
  clearTypes,
} = useFilters<TodoFilterType>({ types: ["pending"], mode: "radio" });

const filteredTodos = computed(() => {
  if (!todos.value) return [];

  return todos.value.filter((todo) => {
    if (vehicleIdFilter.value && todo.vehicleId !== vehicleIdFilter.value) return false;

    if (searchQuery.value) {
      const qr = searchQuery.value.toLowerCase();
      if (!todo.title?.toLowerCase().includes(qr) && !todo.description?.toLowerCase().includes(qr)) return false;
    }

    // Type filters
    if (activeTypes.value.length > 0) {
      const types = activeTypes.value;
      if (types.includes("completed") && !todo.isCompleted) return false;
      if (types.includes("pending") && todo.isCompleted) return false;
    }

    return true;
  });
});
</script>
<template>
  <MobileHeader title="Your Todos">
    <template #actions>
      <ResponsivePopover title="Filters">
        <template #trigger>
          <UChip :show="vehicleIdFilter" text="1" size="3xl">
            <UButton
              color="neutral"
              active-color="primary"
              :active="vehicleIdFilter"
              size="lg"
              variant="outline"
              square
              icon="i-lucide-filter"
            />
          </UChip>
        </template>

        <template #content>
          <div class="gaps-sm flex flex-col md:w-sm">
            <VehicleSelect
              placeholder="Filter by vehicle"
              :value="vehicleIdFilter"
              @value-change="(value) => (vehicleIdFilter = value)"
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
        leading-icon="i-lucide-plus"
        size="lg"
        square
        @click="modalStore.onOpen('createTodo')"
      />
    </template>
  </MobileHeader>

  <MainContentWrapper class="md:pt-8 lg:pt-20">
    <!-- Header -->
    <header class="mb-4 hidden justify-between gap-4 md:flex">
      <h1>Your Todos</h1>

      <Button variant="default" class="" @click="modalStore.onOpen('createTodo')">
        <Icon name="plus" />
        Create Todo
      </Button>
    </header>

    <!-- controls -->
    <div class="mb-4 flex w-full flex-col justify-between gap-4 md:flex-row">
      <!--      Type filters-->
      <div class="flex items-center gap-2">
        <Button size="sm" class="rounded-full" :variant="allTypesActive ? 'default' : 'outline'" @click="clearTypes">
          All
        </Button>

        <Button
          v-for="type in TYPE_FILTERS"
          :key="type.type"
          size="sm"
          class="rounded-full"
          :variant="isTypeActive(type.type) ? 'default' : 'outline'"
          @click="toggleType(type.type)"
        >
          {{ type.label }}
        </Button>
      </div>

      <div class="order-first flex items-center gap-2 md:order-last">
        <UInput
          leading-icon="i-lucide-search"
          size="lg"
          v-model="searchQuery"
          type="text"
          class="w-full max-w-96"
          placeholder="Search..."
        />
        <ResponsivePopover title="Filters">
          <template #trigger>
            <UButton
              variant="outline"
              color="neutral"
              active-color="primary"
              :active="vehicleIdFilter"
              size="lg"
              class="relative hidden md:flex"
              leading-icon="i-lucide-filter"
              label="Filters"
            />
          </template>

          <template #content>
            <div class="gaps-sm flex flex-col md:w-sm">
              <div>
                <VehicleSelect
                  placeholder="Filter by vehicle"
                  :value="vehicleIdFilter"
                  @value-change="(value) => (vehicleIdFilter = value)"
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
      <!-- ── Loading skeletons ────────────────────────────────────── -->
      <div v-if="isLoading" class="flex flex-col">
        <Spinner class="mx-auto my-10" />
      </div>

      <!-- ── Empty state ──────────────────────────────────────────── -->
      <Empty v-else-if="!filteredTodos.length" class="mt-20">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-todo text-todo-foreground">
            <Icon name="todo" />
          </EmptyMedia>
          <EmptyTitle>No todos found</EmptyTitle>
          <EmptyDescription>
            {{
              hasActiveFilters ? "Try adjusting your filters or search query." : "Get started by creating a new todo!"
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button v-if="hasActiveFilters" variant="outline" size="sm" @click="clearAllFilters"> Clear filters </Button>
        </EmptyContent>
      </Empty>

      <TodoTable :todos="filteredTodos" :showVehicle="!vehicleIdFilter" />
    </div>
  </MainContentWrapper>
</template>
