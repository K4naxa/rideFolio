<script lang="ts" setup>
import { ref } from "vue";
import { useModalStore } from "@/stores/modal";
import { AppIcons } from "@/assets/AppIcons.ts";

import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import TodoRail from "@/features/todos/components/TodoRail.vue";
import TodoSections from "@/features/todos/components/TodoSections.vue";
import { useTodoFilters } from "@/features/todos/composables/useTodoFilters.ts";
import TodoFilterDrawer from "@/features/todos/components/TodoFilterDrawer.vue";

const modalStore = useModalStore();

const searchQuery = ref("");
// Undefined means "every vehicle" — the only thing this page adds over the
// per-vehicle one, so it is the only filter it has to own.
const vehicleIdFilter = ref<string | undefined>(undefined);

// One instance for the page: the rail, the mobile drawer and the list all read it.
const filters = useTodoFilters();
</script>

<template>
  <!--  Main wrapper that creates main container and a desktop rail to the right -->
  <div class="grid grid-cols-1 lg:grid-cols-[minMax(0,1fr)_20rem] max-w-wide mx-auto w-full">
    <!--    Main container-->
    <UContainer class="py-4 sm:py-6">
      <header class="mb-4 hidden justify-between gap-4 md:flex">
        <h1>Your Todos</h1>
      </header>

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
          <div class="flex content-center justify-evenly gap-2 ml-auto">
            <div class="lg:hidden">
              <TodoFilterDrawer :filters="filters" />
            </div>
            <UButton
              size="lg"
              class="flex-1 sm:w-auto"
              @click="modalStore.onOpen('createTodo')"
              aria-label="create Todo"
              square
            >
              <Icon name="plus" />
              <span class="hidden md:block">New todo</span>
            </UButton>
          </div>
        </div>
      </div>

      <TodoSections
        :search-query="searchQuery"
        :vehicle-id="vehicleIdFilter"
        :filters="filters"
        show-vehicle
      />
    </UContainer>

    <!-- The rail is desktop-only; the mobile header above carries the same filters. -->
    <TodoRail
      :filters="filters"
      :vehicle-id="vehicleIdFilter"
      :extra-active-count="vehicleIdFilter ? 1 : 0"
      @clear="vehicleIdFilter = undefined"
    >
      <template #filters>
        <VehicleSelect
          placeholder="Filter by vehicle"
          :value="vehicleIdFilter"
          @value-change="(value: string) => (vehicleIdFilter = value)"
        />
      </template>
    </TodoRail>
  </div>
</template>
