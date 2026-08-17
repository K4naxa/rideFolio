<script setup lang="ts">
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const isMobile = useIsMobile();

const open = defineModel<boolean>("open");
const props = defineProps<{
  desktopContentClass?: string;
}>();
</script>

<template>
  <!--  MobileView-->
  <UDrawer
    v-if="isMobile"
    v-model:open="open"
    :ui="{
      header: 'items-start justify-between w-full ',
      actions: 'ml-auto ',
    }"
  >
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
  <UModal
    v-else
    v-model:open="open"
    :ui="{ footer: 'justify', content: props.desktopContentClass }"
  >
    <slot name="trigger" />

    <template #header>
      <slot name="header" />
      <div class="ml-auto flex gap-2 items-start">
        <slot name="actions" />
        <UButton
          variant="outline"
          size="sm"
          color="info"
          @click="open = false"
          :icon="AppIcons.close"
        />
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
