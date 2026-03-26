<script setup lang="ts">
import { RouterView } from "vue-router";
import { computed } from "vue";
import type { IconProps } from "@/components/icons/Icon.vue";
import Icon from "@/components/icons/Icon.vue";
import MainContentWrapper from "@/Layouts/MainContentWrapper.vue";

import { Button } from "@/components/ui/button";
import ScrollableNav from "@/components/ui/ScrollableNav.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";

interface AdminTab {
  to: string;
  label: string;
  id: string;
  icon?: IconProps["name"];
}
const ADMIN_TABS = computed<AdminTab[]>(() => [
  { to: `/admin/feedback`, icon: "overview", label: "Feedback", id: "feedback" },
]);
</script>

<template>
  <div class="flex flex-1 flex-col">
    <div
      class="sticky top-0 z-10 mb-0 flex h-(--vehicle-navbar-height) items-center gap-4 border-b px-4 md:top-0 md:px-8"
    >
      <SectionHeader>Admin layout</SectionHeader>
      <RouterLink
        v-for="tab in ADMIN_TABS"
        :key="tab.id"
        :to="tab.to"
        draggable="false"
        class="flex h-full items-center gap-2 px-2"
        exactActiveClass="border-b-2 border-primary text-primary border-b"
      >
        <Icon v-if="tab.icon" :name="tab.icon" class="h-4 w-4" />
        <span class="">{{ tab.label }}</span>
      </RouterLink>
    </div>

    <!-- Vehicle pages -->
    <main class="mt-8 flex flex-1 flex-col pb-4">
      <MainContentWrapper>
        <RouterView />
      </MainContentWrapper>
    </main>
  </div>
</template>

<style>
:root {
  --vehicle-navbar-height: 3rem;
}
</style>
