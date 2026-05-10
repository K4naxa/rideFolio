<script lang="ts" setup>
import Button from "@/components/ui/button/Button.vue";

import { useTodosAll } from "@/lib/queries/todos/todo-queries";
import { useModalStore } from "@/stores/modal";
import TodoTable from "@/views/VehiclePage/VehicleTodos/components/TodoTable.vue";
import { computed } from "vue";
import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import VehicleSelect from "@/components/forms/VehicleSelect.vue";
import { Spinner } from "@/components/ui/spinner";
import { useFilters } from "@/lib/composables/useFilters.ts";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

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
          class="shrink-0 rounded-full"
          variant="outline"
          color="neutral"
          activeVariant="solid"
          activeColor="primary"
          :active="allTypesActive"
          @click="clearTypes()"
          label="All"
        />

        <UButton
          v-for="tf in TYPE_FILTERS"
          :key="tf.type"
          class="shrink-0 rounded-full"
          variant="outline"
          color="neutral"
          activeColor="primary"
          activeVariant="solid"
          :active="isTypeActive(tf.type)"
          @click="toggleType(tf.type)"
        >
          {{ tf.label }}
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
      <!-- ── Loading skeletons ────────────────────────────────────── -->
      <div v-if="isLoading" class="flex flex-col">
        <Spinner class="mx-auto my-10" />
      </div>

      <UEmpty
        v-else-if="filteredTodos.length === 0"
        class="mt-6"
        title="No todos found"
        :description="
          hasActiveFilters ? 'Try adjusting your filters or search query.' : 'Get started by creating a new note'
        "
        :actions="[
          hasActiveFilters
            ? {
                label: 'Clear filters',
                onClick: clearAllFilters,
                color: 'neutral',
                variant: 'subtle',
              }
            : { label: 'Create your first task', variant: 'subtle', onClick: () => modalStore.onOpen('createTodo') },
        ]"
      />

      <TodoTable :todos="filteredTodos" :showVehicle="!vehicleIdFilter" />
    </div>
  </UContainer>
</template>
