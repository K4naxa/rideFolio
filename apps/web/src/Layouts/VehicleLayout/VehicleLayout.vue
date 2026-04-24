<script setup lang="ts">
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { RouterView } from "vue-router";
import { computed, useTemplateRef } from "vue";
import VehicleHero from "./components/VehicleHero.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import ScrollableNav from "@/components/ui/ScrollableNav.vue";
import type { NavigationMenuItem } from "@nuxt/ui";

const { currentVehicleId, currentVehicle } = useCurrentVehicle();

const VEHICLE_TABS = computed<NavigationMenuItem[]>(() => [
  {
    to: `/vehicles/${currentVehicleId.value}`,
    icon: "i-lucide-layout-dashboard",
    label: "Overview",
    id: "overview",
    exact: true,
  },
  {
    to: `/vehicles/${currentVehicleId.value}/todos`,
    icon: "i-lucide-list-check",
    label: "To-dos",
    id: "todos",
  },
  {
    to: `/vehicles/${currentVehicleId.value}/notes`,
    icon: "i-lucide-sticky-note",
    label: "Notes",
    id: "notes",
  },
  {
    to: `/vehicles/${currentVehicleId.value}/shopping-list`,
    icon: "i-lucide-shopping-basket",
    label: "Shopping list",
    id: "shopping-list",
  },
]);

const toolbarRef = useTemplateRef<{ $el: HTMLElement }>("toolbarRef");
const scrollEl = computed(() => toolbarRef.value?.$el);
const { style } = useScrollShadow(scrollEl, { orientation: "horizontal" });
</script>

<template>
  <Teleport to="#page-header-title" defer>
    <h1 class="truncate transition-opacity duration-150">
      {{ currentVehicle?.vehicleData.name }}
    </h1>
  </Teleport>

  <Teleport to="#page-header-actions" defer>
    <VehicleControls />
  </Teleport>

  <div class="flex min-w-0 flex-1 flex-col">
    <VehicleHero />

    <UContainer>
      <!-- Vehicle navigation tabs -->
      <nav class="bg-background sticky top-0 z-10 md:static">
        <!-- Mobile nav -->
        <!--      <div class="w-full">-->
        <!--        <ScrollableNav class="flex w-full gap-2">-->
        <!--          <UButton-->
        <!--            :to="tab.to"-->
        <!--            v-for="tab in VEHICLE_TABS"-->
        <!--            :key="tab.id"-->
        <!--            draggable="false"-->
        <!--            variant="outline"-->
        <!--            color="neutral"-->
        <!--            :icon="tab.icon"-->
        <!--            :label="tab.label"-->
        <!--            exact-->
        <!--            active-color="primary"-->
        <!--            active-variant="solid"-->
        <!--          />-->
        <!--        </ScrollableNav>-->
        <!--      </div>-->

        <UDashboardToolbar ref="toolbarRef" :style="style" class="scrollbar-none -mx-4 overflow-x-auto sm:-mx-6">
          <UNavigationMenu :items="VEHICLE_TABS" highlight orientation="horizontal" class="-mx-2" />
        </UDashboardToolbar>
      </nav>
      <!-- Vehicle pages -->
      <main class="mt-8 flex flex-1 flex-col pb-4">
        <RouterView />
      </main>
    </UContainer>
  </div>
</template>
