<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
</script>
<template>
  <div class="flex flex-col" id="authLayout">
    <UDashboardGroup class="bg-background">
      <AppSidebar />
      <ResponsiveNotification />

      <UDashboardPanel :ui="{ body: 'p-0 sm:p-0' }">
        <template #header>
          <div id="page-header-mobile" />
        </template>

        <template #body>
          <RouterView />
        </template>
        <template #footer>
          <MobileBottomNav />
        </template>
      </UDashboardPanel>
    </UDashboardGroup>
  </div>
</template>
