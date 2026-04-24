<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";
</script>
<template>
  <div class="flex flex-col" id="authLayout">
    <UDashboardGroup class="bg-background">
      <AppSidebar />
      <ResponsiveNotification />

      <UDashboardPanel :ui="{ body: 'p-0 sm:p-0' }">
        <template #header>
          <UDashboardNavbar :toggle="false" :ui="{ root: 'lg:hidden h-(--ui-header-height)' }">
            <template #leading>
              <NotificationTrigger />
            </template>

            <template #title>
              <span id="page-header-title" class="contents" />
            </template>

            <template #right>
              <span id="page-header-actions" class="contents" />
            </template>
          </UDashboardNavbar>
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
