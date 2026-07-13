<script setup lang="ts">
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { RouterView } from "vue-router";
import { computed, useTemplateRef } from "vue";
import VehicleHero from "./components/VehicleHero.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";

import type { NavigationMenuItem } from "@nuxt/ui";
import { useScrollShadow } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useVehicleByIdQuery } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { isAxiosError } from "axios";
import VehicleNotFound from "./components/VehicleNotFound.vue";

const { currentVehicleId, currentVehicle } = useCurrentVehicle();

// Validate that the user has access to the vehicle and the server doesn't return 404.
// Pass the ref, not its value — the layout is reused when switching between vehicles.
const { error } = useVehicleByIdQuery(currentVehicleId);
const isVehicleNotFound = computed(() => isAxiosError(error.value) && error.value.response?.status === 404);

const VEHICLE_TABS = computed<NavigationMenuItem[]>(() => [
  {
    to: `/vehicles/${currentVehicleId.value}`,
    icon: AppIcons.overview,
    label: "Overview",
    id: "overview",
    exact: true,
  },
  {
    to: `/vehicles/${currentVehicleId.value}/todos`,
    icon: AppIcons.todo,
    label: "To-dos",
    id: "todos",
  },
  {
    to: `/vehicles/${currentVehicleId.value}/notes`,
    icon: AppIcons.notes,
    label: "Notes",
    id: "notes",
  },
  {
    to: `/vehicles/${currentVehicleId.value}/shopping-list`,
    icon: AppIcons.shopping,
    label: "Shopping list",
    id: "shopping-list",
  },
]);

const toolbarRef = useTemplateRef<{ $el: HTMLElement }>("toolbarRef");
const scrollEl = computed(() => toolbarRef.value?.$el);
const { style } = useScrollShadow(scrollEl, { orientation: "horizontal" });
</script>

<template>
  <MobileHeader :title="currentVehicle?.vehicleData.name" show-back back-to="/dashboard">
    <template #actions v-if="!isVehicleNotFound">
      <VehicleControls />
    </template>
  </MobileHeader>

  <!--
         The vehicle is missing or no longer shared with the user. The server returns the same 404 for both
          cases on purpose, so show one calm state instead of the hero and tabs full of failed requests.
        -->
  <UContainer v-if="isVehicleNotFound" class="flex flex-1 flex-col"> <VehicleNotFound /> </UContainer>

  <div v-else class="flex min-w-0 flex-1 flex-col">
    <VehicleHero />

    <UContainer class="pb-0!">
      <!-- Vehicle navigation tabs -->
      <nav class="bg-background/50 sticky top-[var(--header-height)] z-10 backdrop-blur-sm">
        <UDashboardToolbar ref="toolbarRef" :style="style" class="scrollbar-none -mx-4 overflow-x-auto sm:-mx-6">
          <UNavigationMenu :items="VEHICLE_TABS" highlight orientation="horizontal" class="-mx-2" />
        </UDashboardToolbar>
      </nav>
    </UContainer>
    <!-- Vehicle pages -->
    <UContainer class="flex flex-1 flex-col">
      <RouterView />
    </UContainer>
  </div>
</template>
