<script setup lang="ts">
import VehicleScrollArea from "@/components/VehicleScrollArea.vue";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";

import DashboardNotes from "./components/DashboardNotes.vue";
import DashboardShopping from "./components/DashboardShopping.vue";
import DashboardReminders from "./components/DashboardReminders.vue";
import QuickLinkSection from "./components/QuickLinkSection.vue";
import TodoPreviewSection from "@/features/todos/components/TodoPreviewSection.vue";
</script>

<template>
  <MobileHeader title="Dashboard" show-notifications />

  <UContainer class="gaps-md flex flex-col">
    <VehicleScrollArea size="lg" />

    <!-- Main 2-col grid -->
    <div class="gaps-lg grid grid-cols-1 lg:grid-cols-[2fr_1fr]">
      <!-- Left column: Todos + Notes -->
      <div class="gaps-lg flex flex-col">
        <TodoPreviewSection showViewAll />
        <DashboardNotes />
      </div>

      <!-- Right column: Reminders + Quick Links + Shopping -->
      <div class="gaps-lg flex flex-col">
        <DashboardReminders />
        <QuickLinkSection />
        <DashboardShopping />
      </div>
    </div>
  </UContainer>
</template>
