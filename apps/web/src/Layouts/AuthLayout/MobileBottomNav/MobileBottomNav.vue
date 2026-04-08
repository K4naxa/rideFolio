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
    <div
      class="bg-background/85 bottom-safe-area! fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t px-1 py-1 backdrop-blur-md"
    >
      <!-- Dashboard -->
      <RouterLink
        to="/dashboard"
        active-class="text-accent! fill-primary"
        class="text-muted-foreground flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
      >
        <Icon name="home" class="size-6" />
        <span>Dashboard</span>
      </RouterLink>

      <!-- Vehicles Drawer -->
      <MobileVehiclesDrawer />

      <!-- Create Action Drawer — centre FAB -->
      <MobileCreateLogDrawer />

      <!-- Timeline -->
      <RouterLink
        to="/timeline"
        class="text-muted-foreground flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
        active-class="text-accent!"
      >
        <RouteIcon class="size-6" />
        <span>Timeline</span>
      </RouterLink>

      <!-- Profile Drawer -->
      <MobileProfileMenuDrawer />
    </div>
  </section>
</template>
