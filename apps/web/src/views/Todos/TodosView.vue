<script lang="ts" setup>
import { ref } from "vue";

import AppPageHeader from "@/components/app/AppPageHeader.vue";
import AppToolbarFilter from "@/components/app/toolbar/AppToolbarFilter.vue";
import VehicleFilterList from "@/components/vehicles/VehicleFilterList.vue";
import TodoSections from "@/features/todos/components/TodoSections.vue";
import TodoToolbar from "@/features/todos/components/TodoToolbar.vue";
import { useTodoFilters } from "@/features/todos/composables/useTodoFilters.ts";
import { useVehicleFilter } from "@/lib/composables/useVehicleFilter.ts";

const searchQuery = ref("");
// Undefined means "every vehicle" — the only thing this page adds over the
// per-vehicle one, so it is the only filter it has to own.
const vehicleIdFilter = ref<string | undefined>(undefined);
const vehicleFilter = useVehicleFilter(vehicleIdFilter);

// One instance for the page: the toolbar, the summary, the phone sheet and the list all read it.
const filters = useTodoFilters();
</script>

<template>
  <!-- Full width: the list's desktop columns use the space a side rail used to take. -->
  <UContainer class="max-w-wide flex flex-col gap-6 py-4 sm:py-6">
    <AppPageHeader title="To-dos" description="Everything waiting on your vehicles" />

    <TodoToolbar
      v-model:search="searchQuery"
      :filters="filters"
      :vehicle-id="vehicleIdFilter"
      :extra-active-count="vehicleFilter.isNarrowed.value ? 1 : 0"
      @clear="vehicleIdFilter = undefined"
    >
      <template #filters>
        <AppToolbarFilter
          label="Vehicle"
          :summary="vehicleFilter.summary.value"
          :active="vehicleFilter.isNarrowed.value"
          width="w-52"
        >
          <template #default="{ close }">
            <VehicleFilterList :options="vehicleFilter.options.value" @select="close()" />
          </template>
        </AppToolbarFilter>
      </template>
    </TodoToolbar>

    <TodoSections :search-query="searchQuery" :vehicle-id="vehicleIdFilter" :filters="filters" show-vehicle />
  </UContainer>
</template>
