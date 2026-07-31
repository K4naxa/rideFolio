<script setup lang="ts">
import { ref } from "vue";
import { useModalStore } from "@/stores/modal";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { AppIcons } from "@/assets/AppIcons.ts";

import Icon from "@/components/icons/Icon.vue";
import TodoRail from "@/features/todos/components/TodoRail.vue";
import TodoSections from "@/features/todos/components/TodoSections.vue";

const { currentVehicleId } = useCurrentVehicle();
const modalStore = useModalStore();

const searchQuery = ref("");
</script>

<template>
  <!--  Main wrapper that creates main container and a desktop rail to the right -->
  <div class="grid grid-cols-1 lg:grid-cols-[minMax(0,1fr)_20rem] max-w-wide mx-auto w-full">
    <!--    Main container-->
    <UContainer class="py-4 sm:py-6">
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
            <UButton
              size="lg"
              class="flex-1 sm:w-auto"
              @click="modalStore.onOpen('createTodo')"
              aria-label="create Todo"
            >
              <Icon name="plus" />
              <span class="hidden md:block">New todo</span>
            </UButton>
          </div>
        </div>
      </div>

      <TodoSections :search-query="searchQuery" :vehicle-id="currentVehicleId" />
    </UContainer>

    <TodoRail />
  </div>
</template>
