<script setup lang="ts">
import { AppIcons } from "@/assets/AppIcons.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import AppPageHeader from "@/components/app/AppPageHeader.vue";

const isMobile = useIsMobile();
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- On phones the admin header already carries the title. -->
    <AppPageHeader v-if="!isMobile" title="Users" description="Everyone with a RideFolio account" />
    <UEmpty :icon="AppIcons.users" title="No users to show yet" description="The user list arrives in the next step." />
  </div>
</template>
