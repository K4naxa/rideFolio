<script setup lang="ts">
import MobileCreateLogDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileCreateLogDrawer.vue";
import MobileVehiclesDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileVehiclesDrawer.vue";
import MobileProfileMenuDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileProfileMenuDrawer.vue";
</script>

<template>
  <UContainer class="flex gap-4 items-center">
    <div
      class="grid grid-cols-4 items-center border backdrop-blur-xl bg-elevated/50 h-fit flex-1 rounded-full px-3 py-2.5"
    >
      <!-- Dashboard -->
      <UButton
        variant="link"
        color="neutral"
        exact
        to="/dashboard"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 font-medium tracking-wide transition-colors duration-100"
        active-class="text-brand"
        inactive-class="text-dimmed"
      >
        <!--        <Icon name="home" class="size-6" />-->
        <AppMonoLabel class="text-current">Home</AppMonoLabel>
      </UButton>

      <UButton
        variant="link"
        color="neutral"
        exact
        to="/timeline"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 font-medium tracking-wide transition-colors duration-100"
        active-class="text-brand"
        inactive-class="text-dimmed"
      >
        <!--        <RouteIcon class="size-6" />-->
        <AppMonoLabel class="text-current">Timeline</AppMonoLabel>
      </UButton>

      <!-- Vehicles Drawer -->
      <MobileVehiclesDrawer />

      <!-- Create Action Drawer — centre FAB -->

      <!-- Timeline -->

      <!-- Profile Drawer -->
      <MobileProfileMenuDrawer />
    </div>

    <MobileCreateLogDrawer />
  </UContainer>
</template>
