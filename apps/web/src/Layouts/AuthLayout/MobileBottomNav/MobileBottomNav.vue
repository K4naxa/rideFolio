<script setup lang="ts">
import MobileCreateLogDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileCreateLogDrawer.vue";
import MobileVehiclesDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileVehiclesDrawer.vue";
</script>

<template>
  <UContainer class="flex items-center gap-4">
    <div
      class="grid h-fit flex-1 grid-cols-3 items-center rounded-full border bg-elevated/50 px-3 py-2.5 backdrop-blur-xl"
    >
      <!-- Dashboard -->
      <ULink
        exact
        to="/dashboard"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 font-medium tracking-wide transition-colors duration-100"
        active-class="text-primary"
        inactive-class="text-dimmed"
      >
        <!--        <Icon name="home" class="size-6" />-->
        <AppMonoLabel class="text-current">Home</AppMonoLabel>
      </ULink>

      <ULink
        exact
        to="/timeline"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 font-medium tracking-wide transition-colors duration-100"
        active-class="text-primary"
        inactive-class="text-dimmed"
      >
        <!--        <RouteIcon class="size-6" />-->
        <AppMonoLabel class="text-current">Timeline</AppMonoLabel>
      </ULink>

      <!-- Vehicles Drawer -->
      <MobileVehiclesDrawer />
    </div>

    <MobileCreateLogDrawer />
  </UContainer>
</template>
