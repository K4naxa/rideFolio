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
import { isResourceUnavailableError } from "@/lib/api.ts";
import VehicleNotFound from "./components/VehicleNotFound.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const { currentVehicleId, currentVehicle } = useCurrentVehicle();
const isMobile = useIsMobile();

// Validate that the user has access to the vehicle and the server doesn't reject the id.
// Pass the ref, not its value — the layout is reused when switching between vehicles.
const { error } = useVehicleByIdQuery(currentVehicleId);
const isVehicleNotFound = computed(() => isResourceUnavailableError(error.value));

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
  <UContainer v-if="isVehicleNotFound" class="flex flex-1 flex-col">
    <VehicleNotFound />
  </UContainer>

  <div v-else class="flex min-w-0 flex-1 flex-col">
    <VehicleHero />

    <UContainer class="py-0!">
      <!-- Vehicle navigation tabs -->
      <nav class="bg-background/50 sticky top-[var(--header-height)] z-10 backdrop-blur-sm">
        <div
          ref="toolbarRef"
          :style="style"
          class="scrollbar-none overflow-x-auto mobileOffScreenScroll lg:border-b"
        >
          <UNavigationMenu
            v-if="!isMobile"
            :items="VEHICLE_TABS"
            highlight
            orientation="horizontal"
            :ui="{ list: 'gap-2' }"
          />
          <nav v-else class="flex gap-2 py-1">
            <UButton
              v-for="tab in VEHICLE_TABS"
              :key="tab.id"
              :to="tab.to"
              :label="tab.label"
              size="lg"
              exact
              activeColor="primary"
              activeVariant="solid"
              variant="subtle"
              inactive-class="text-toned hover:text-toned"
              class="rounded-2xl px-3.5 py-2"
            />
          </nav>
        </div>
      </nav>
    </UContainer>
    <!-- Vehicle pages -->
    <UContainer class="flex flex-1 flex-col">
      <RouterView />
    </UContainer>
  </div>
</template>
