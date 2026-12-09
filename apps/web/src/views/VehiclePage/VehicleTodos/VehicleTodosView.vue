<script setup lang="ts">
import { ref } from "vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";

import TodoSections from "@/features/todos/components/TodoSections.vue";
import TodoToolbar from "@/features/todos/components/TodoToolbar.vue";
import { useTodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

const { currentVehicleId } = useCurrentVehicle();

const searchQuery = ref("");

// One instance for the page: the toolbar, the summary, the phone sheet and the list all read it.
const filters = useTodoFilters();
</script>

<template>
  <!-- Full width: the list's desktop columns use the space a side rail used to take. -->
  <UContainer class="flex max-w-wide flex-col gap-6 py-4 sm:py-6">
    <TodoToolbar v-model:search="searchQuery" :filters="filters" :vehicle-id="currentVehicleId" />

    <TodoSections :search-query="searchQuery" :vehicle-id="currentVehicleId" :filters="filters" />
  </UContainer>
</template>
