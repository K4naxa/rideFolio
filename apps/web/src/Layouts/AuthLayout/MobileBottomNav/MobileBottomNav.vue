<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { RouteIcon } from "@lucide/vue";

import MobileCreateLogDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileCreateLogDrawer.vue";
import MobileVehiclesDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileVehiclesDrawer.vue";
import MobileProfileMenuDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileProfileMenuDrawer.vue";

const isMobile = useIsMobile();
</script>

<template>
  <section v-if="isMobile">
    <div class="bottom-safe-area grid grid-cols-5 items-center border-t px-1 pt-1">
      <!-- Dashboard -->
      <UButton
        variant="link"
        color="neutral"
        activeColor="primary"
        to="/dashboard"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
      >
        <Icon name="home" class="size-6" />
        <span>Dashboard</span>
      </UButton>

      <!-- Vehicles Drawer -->
      <MobileVehiclesDrawer />

      <!-- Create Action Drawer — centre FAB -->
      <MobileCreateLogDrawer />

      <!-- Timeline -->
      <UButton
        variant="link"
        color="neutral"
        activeColor="primary"
        to="/timeline"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
      >
        <RouteIcon class="size-6" />
        <span>Timeline</span>
      </UButton>

      <!-- Profile Drawer -->
      <MobileProfileMenuDrawer />
    </div>
  </section>
</template>
