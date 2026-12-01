<script setup lang="ts">
/**
 * AdminPanelView — the bare `/admin`: the list of admin sections on phones.
 * Desktop has no panel page (the tabs are the index), so it opens the first
 * section instead.
 */
import { watchEffect } from "vue";
import { useRouter } from "vue-router";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { adminSections } from "@/features/admin/adminSections.ts";

const router = useRouter();
const isMobile = useIsMobile();

watchEffect(() => {
  if (!isMobile.value) void router.replace({ name: adminSections[0].name });
});
</script>

<template>
  <AppMenuList v-if="isMobile">
    <AppMenuRow
      v-for="section in adminSections"
      :key="section.name"
      :to="{ name: section.name }"
      :label="section.label"
      :description="section.description"
      :icon="section.icon"
    />
  </AppMenuList>
</template>
