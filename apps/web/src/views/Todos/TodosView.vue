<script lang="ts" setup>
import { ref } from "vue";

import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import TodoSections from "@/features/todos/components/TodoSections.vue";
import TodoToolbar from "@/features/todos/components/TodoToolbar.vue";
import { useTodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

const searchQuery = ref("");
// Undefined means "every vehicle" — the only thing this page adds over the
// per-vehicle one, so it is the only filter it has to own.
const vehicleIdFilter = ref<string | undefined>(undefined);

// One instance for the page: the toolbar, the summary, the phone sheet and the list all read it.
const filters = useTodoFilters();
</script>

<template>
  <!-- Full width: the list's desktop columns use the space a side rail used to take. -->
  <UContainer class="max-w-wide flex flex-col gap-6 py-4 sm:py-6">
    <h1 class="hidden md:block">To-dos</h1>

    <!-- The vehicle picker is inline on desktop and inside the sheet on phones, which
         also gives phones a vehicle filter they did not have while it lived in the rail. -->
    <TodoToolbar
      v-model:search="searchQuery"
      :filters="filters"
      :vehicle-id="vehicleIdFilter"
      :extra-active-count="vehicleIdFilter ? 1 : 0"
      @clear="vehicleIdFilter = undefined"
    >
      <template #filters>
        <VehicleSelect
          placeholder="All vehicles"
          :value="vehicleIdFilter"
          class="w-full lg:w-56"
          size="lg"
          @value-change="(value: string) => (vehicleIdFilter = value)"
        />
      </template>
    </TodoToolbar>

    <TodoSections
      :search-query="searchQuery"
      :vehicle-id="vehicleIdFilter"
      :filters="filters"
      show-vehicle
    />
  </UContainer>
</template>
