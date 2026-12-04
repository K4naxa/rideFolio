<script setup lang="ts">
import { RouterView } from "vue-router";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const isMobile = useIsMobile();
</script>

<template>
  <!--  Nuxt Wrapper -->
  <!-- ignoreNonKeyboardFocus: dialogs auto-focus their first focusable element on
       open (e.g. a modal's close/delete button). UTooltip opens on any `focus`
       event by default, so that programmatic focus was popping tooltips open
       immediately instead of on hover/keyboard-tab. This restricts opening to
       real `:focus-visible` keyboard focus. -->
  <UApp :toaster="{ position: isMobile ? 'top-center' : 'bottom-right' }" :tooltip="{ ignoreNonKeyboardFocus: true }">
    <RouterView />
  </UApp>
</template>
