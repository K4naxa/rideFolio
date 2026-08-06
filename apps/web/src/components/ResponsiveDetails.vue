<script setup lang="ts">
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const isMobile = useIsMobile();

const open = defineModel<boolean>("open");
</script>

<template>
  <!--  MobileView-->
  <UDrawer v-if="isMobile" v-model:open="open" :ui="{ header: 'items-start' }">
    <slot name="trigger" />

    <template #header>
      <slot name="header" />

      <div class="ml-auto">
        <slot name="actions" />
      </div>
    </template>

    <template #body>
      <slot name="body" />
    </template>
    <template #footer>
      <slot name="footer" />
    </template>
  </UDrawer>

  <!--  Desktop view-->
  <UModal v-else v-model:open="open">
    <slot name="trigger" />

    <template #header>
      <slot name="header" />
      <div>
        <slot name="actions" />
        <UButton variant="outline" color="neutral" :icon="AppIcons.close" />
      </div>
    </template>
    <template #body>
      <slot name="body" />
    </template>
    <template #footer>
      <slot name="footer" />
    </template>
  </UModal>
</template>

<style scoped></style>
