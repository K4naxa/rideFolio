<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
</script>
<template>
  <div class="flex flex-col" id="authLayout">
    <UDashboardGroup storage="cookie" class="bg-background">
      <AppSidebar />

      <UDashboardPanel>
        <ResponsiveNotification />
        <RouterView />
      </UDashboardPanel>
    </UDashboardGroup>
  </div>
  <MobileBottomNav />
</template>
