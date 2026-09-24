<script setup lang="ts">
import { computed } from "vue";

import VehicleScrollArea from "@/components/VehicleScrollArea.vue";

import QuickLinkSection from "./components/QuickLinkSection.vue";
import GarageSpendCard from "./components/GarageSpendCard.vue";
import NeedsAttentionSection from "@/features/needs-attention/components/NeedsAttentionSection.vue";

import { useAuth } from "@/lib/authClient";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import { formatDate } from "@/lib/utils/date.ts";

import MobileProfileMenuDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileProfileMenuDrawer.vue";

const { session } = useAuth();
const { data: vehicles } = useVehicles();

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

    <div class="gaps-md grid w-full grid-cols-1 lg:grid-cols-2">
      <!--
        On desktop the garage card sets the row height; needs-attention is taken out of
        flow so it fills that row and scrolls instead of growing it. On mobile it sizes itself.
      -->
      <div class="relative min-h-0">
        <NeedsAttentionSection class="lg:absolute lg:inset-0" />
      </div>

      <GarageSpendCard class="flex flex-col [&>article]:flex-1" />
    </div>

    <QuickLinkSection />
  </UContainer>
</template>
