<script setup lang="ts">
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { RouterView } from "vue-router";
import { computed } from "vue";
import VehicleHero from "./components/VehicleHero.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";

import { useVehicleByIdQuery } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { isResourceUnavailableError } from "@/lib/api.ts";
import VehicleNotFound from "./components/VehicleNotFound.vue";
import VehicleNav from "@/Layouts/VehicleLayout/components/VehicleNav.vue";

const { currentVehicleId, currentVehicle } = useCurrentVehicle();

// Validate that the user has access to the vehicle and the server doesn't reject the id.
// Pass the ref, not its value — the layout is reused when switching between vehicles.
const { error } = useVehicleByIdQuery(currentVehicleId);
const isVehicleNotFound = computed(() => isResourceUnavailableError(error.value));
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
      <nav class="bg-background/50 sticky top-(--header-height) z-10 backdrop-blur-sm">
        <VehicleNav />
      </nav>
    </UContainer>
    <!-- Vehicle pages -->
    <UContainer class="flex flex-1 flex-col py-4 sm:py-6">
      <RouterView />
    </UContainer>
  </div>
</template>
