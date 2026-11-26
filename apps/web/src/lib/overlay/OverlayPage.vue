<script setup lang="ts">
/**
 * OverlayPage — the shell for every `presentation: "overlay"` route.
 *
 * One component, two adapters picked by viewport:
 * - Mobile: a full-screen page in normal document flow, so iOS scrolls a
 *   focused input into view itself. A sticky header carries a back button,
 *   since home-screen apps on iOS have no swipe-back.
 * - Desktop: a modal over the page the overlay was opened from.
 *
 * Callers supply content only. Back, close, the page behind and the motion
 * all come from `overlayRoutes.ts`.
 */
import { nextTick, onMounted, useTemplateRef } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useExtensionSafeDismiss } from "@/lib/composables/useExtensionSafeDismiss.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

defineProps<{
  title: string;
  description?: string;
}>();

const isMobile = useIsMobile();
const { back, close } = useOverlay();
const dismissGuard = useExtensionSafeDismiss();

/*
  A route change does not move focus on its own, and the control that opened
  this page is gone on mobile. Starting at the heading tells screen-reader
  users where they are. Desktop needs nothing here: the modal manages focus.
  One tick later, because moving a focused node blurs it, and a parent may
  still move this one right after mount (the component test renderer does).
*/
const heading = useTemplateRef("heading");
onMounted(() => nextTick(() => heading.value?.focus({ preventScroll: true })));
</script>

<template>
  <div v-if="isMobile" class="surface-1 bottom-safe-area flex min-h-app flex-1 flex-col">
    <header class="surface-0 sticky top-(--sticky-top) z-20 flex items-center gap-2 border-b border-default px-3 py-2">
      <UButton variant="ghost" color="neutral" :icon="AppIcons.arrowLeft" aria-label="Back" @click="back()" />
      <h1 ref="heading" tabindex="-1" class="min-w-0 flex-1 truncate text-base font-semibold">{{ title }}</h1>
      <slot name="actions" />
    </header>

    <div class="flex flex-1 flex-col gap-4 px-5 py-4">
      <slot />
    </div>

    <footer v-if="$slots.footer" class="mt-auto grid gap-3 px-5 py-3">
      <slot name="footer" />
    </footer>
  </div>

  <UModal
    v-else
    :open="true"
    :title="title"
    :description="description"
    :close="false"
    :content="dismissGuard"
    @update:open="(open: boolean) => !open && close()"
  >
    <template #actions>
      <div class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <UButton color="neutral" variant="ghost" :icon="AppIcons.close" aria-label="Close" @click="close()" />
      </div>
    </template>

    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </UModal>
</template>
