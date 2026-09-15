<script setup lang="ts">
import { computed } from "vue";

import VehicleScrollArea from "@/components/VehicleScrollArea.vue";

import DashboardNotes from "./components/DashboardNotes.vue";
import DashboardReminders from "./components/DashboardReminders.vue";
import QuickLinkSection from "./components/QuickLinkSection.vue";
import TodoPreviewSection from "@/features/todos/components/TodoPreviewSection.vue";

import { useAuth } from "@/lib/authClient";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import { useRouter } from "vue-router";
import { formatDate } from "@/lib/utils/date.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useEntitlements } from "@/lib/composables/useEntitlements";
import MobileProfileMenuDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileProfileMenuDrawer.vue";

const { session } = useAuth();
const { data: vehicles } = useVehicles();

const router = useRouter();
const { canCreateVehicle } = useEntitlements();

// `dateStyle: undefined` clears formatDate's default — Intl rejects a preset
// and individual components together.
const today = formatDate(new Date(), {
  dateStyle: undefined,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const greeting = computed(() => {
  const hour = new Date().getHours();
  const partOfDay = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const firstName = session.value?.data?.user?.name?.trim().split(/\s+/)[0];
  return firstName ? `Good ${partOfDay}, ${firstName}` : `Good ${partOfDay}`;
});
</script>

<template>
  <UContainer class="gaps-md flex flex-col py-4 sm:py-6">
    <header class="flex items-center justify-between gap-4">
      <div class="flex min-w-0 flex-col">
        <AppMonoLabel>{{ today }}</AppMonoLabel>
        <h1 class="text-2xl lg:text-3xl">{{ greeting }}</h1>
      </div>

      <div class="gap-3 hidden lg:flex">
        <UButton
          :icon="AppIcons.plus"
          v-if="canCreateVehicle"
          color="neutral"
          variant="subtle"
          class="shrink-0"
          @click="router.push({ name: 'VehicleNew' })"
        >
          Add vehicle
        </UButton>

        <SidebarCreateLogPopover class="w-fit ml-auto text-sm" />
      </div>

      <MobileProfileMenuDrawer class="block lg:hidden" />
    </header>

    <div class="flex flex-col gap-2">
      <!-- Count is mono because it is data about the section, not part of its name. -->
      <h3 class="flex items-baseline gap-2">
        Your vehicles
        <AppMonoLabel v-if="vehicles?.length">{{ vehicles.length }}</AppMonoLabel>
      </h3>

      <VehicleScrollArea size="lg" />
    </div>

    <div class="gaps-md grid min-h-0 w-full xl:grid-cols-2">
      <TodoPreviewSection showViewAll />
      <DashboardReminders />
    </div>
    <!-- Main 2-col grid -->
    <div class="gaps-md grid min-h-0 w-full xl:grid-cols-3">
      <DashboardNotes class="col-span-2" />
      <QuickLinkSection />
    </div>
  </UContainer>
</template>
