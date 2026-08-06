<script setup lang="ts">
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { RouterView } from "vue-router";
import { computed } from "vue";
import VehicleHero from "./components/VehicleHero.vue";

import { useVehicle } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { isResourceUnavailableError } from "@/lib/api.ts";
import VehicleNotFound from "./components/VehicleNotFound.vue";
import VehicleNav from "@/Layouts/VehicleLayout/components/VehicleNav.vue";

const { currentVehicleId } = useCurrentVehicle();

// Validate that the user has access to the vehicle and the server doesn't reject the id.
// Pass the ref, not its value — the layout is reused when switching between vehicles.
const { error } = useVehicle(currentVehicleId);
const isVehicleNotFound = computed(() => isResourceUnavailableError(error.value));
</script>

<template>
  <!--
         The vehicle is missing or no longer shared with the user. The server returns the same 404 for both
          cases on purpose, so show one calm state instead of the hero and tabs full of failed requests.
        -->
  <UContainer v-if="isVehicleNotFound" class="flex flex-1 flex-col">
    <VehicleNotFound />
  </UContainer>

  <!--
    The nav's height is published here rather than on `:root`, so it exists exactly where
    the nav does. Pages under this layout (the todo rail) offset their sticky regions by
    it; pages outside it must not, and a `:root` declaration would follow them there once
    this chunk had loaded.
  -->
  <div v-else class="[--vehicle-nav-height:3rem] flex min-w-0 flex-1 flex-col">
    <VehicleHero />

    <!--
      Sticky lives on the container, not the <nav>: a sticky element only travels inside its
      own parent's box, so wrapping the nav in a nav-height container gives it nowhere to go.
      Offset by the fixed mobile header (see AuthLayout) so it parks below it instead of under it.
      The padding is load-bearing: ScrollableNav bleeds itself out with -mx-4/-6 and re-adds the
      same padding inside, so without it here the tab strip overflows the viewport on mobile.
      Dropped at lg, where that strip is hidden and the desktop toolbar wants to run full width.
    -->
    <!--
      The pill strip gets the `fade-backdrop` veil so the blur fades out at the bottom instead of
      ending on a hard edge. At lg the desktop toolbar takes over and wants that hard edge, so the
      veil is switched off and the container carries a plain blur itself.
    -->
    <div
      class="fade-backdrop lg:fade-backdrop-none lg:bg-background/50 sticky z-20 px-4 py-0! sm:px-6 lg:px-0 lg:backdrop-blur-sm"
      :style="{ top: 'var(--header-height, 0px)' }"
    >
      <!-- Vehicle navigation tabs -->
      <nav>
        <VehicleNav />
      </nav>
    </div>
    <!-- Vehicle pages -->
    <div class="flex flex-1 flex-col">
      <RouterView />
    </div>
  </div>
</template>
