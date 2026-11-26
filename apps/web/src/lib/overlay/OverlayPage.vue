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
import type { RouteLocationRaw } from "vue-router";
import type { ModalProps } from "@nuxt/ui";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useExtensionSafeDismiss } from "@/lib/composables/useExtensionSafeDismiss.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = defineProps<{
  title: string;
  description?: string;
  /**
   * The page this one sits on inside the overlay, e.g. a settings section for
   * one of its forms. With it, mobile Back and desktop Close return there
   * (via history when possible) instead of leaving the whole overlay.
   */
  backTo?: RouteLocationRaw;
  /**
   * Desktop modal slot classes for a bespoke layout, like the settings dialog.
   * Replaces `FORM_DIALOG_UI` rather than merging with it, so a custom layout
   * starts from Nuxt UI's defaults instead of fighting the form spacing.
   */
  ui?: ModalProps["ui"];
}>();

/*
  The desktop look of a form overlay (change email, redeem a code, …). Edit
  here to restyle all of them: no dividers, the title and fields share one
  column, and the actions close the dialog at the bottom right. Field spacing
  inside the form is the form's own `gap`.
*/
const FORM_DIALOG_UI: ModalProps["ui"] = {
  content: "divide-y-0",
  header: "min-h-0 px-6 pt-5 pb-0 sm:px-6",
  body: "flex flex-col gap-4 px-6 py-5 sm:px-6 sm:py-5",
  footer: "justify-end gap-2 px-6 pt-0 pb-5 sm:px-6",
};

const isMobile = useIsMobile();
const { back, close } = useOverlay();
const dismissGuard = useExtensionSafeDismiss();

function dismiss() {
  return props.backTo ? back(props.backTo) : close();
}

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
      <UButton
        variant="ghost"
        color="neutral"
        :icon="AppIcons.arrowLeft"
        aria-label="Back"
        @click="back(props.backTo)"
      />
      <!--
        Focused only so screen readers start here; tabindex="-1" keeps it out of
        the Tab order, so it is never a keyboard stop and needs no focus ring.
        Without this, mobile browsers draw one on open and again when the phone
        is unlocked, as they restore focus to it.
      -->
      <h1 ref="heading" tabindex="-1" class="min-w-0 flex-1 truncate text-xl font-semibold focus:outline-none">
        {{ title }}
      </h1>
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
    :ui="ui ?? FORM_DIALOG_UI"
    @update:open="(open: boolean) => !open && dismiss()"
  >
    <template #actions>
      <div class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :icon="AppIcons.close"
          aria-label="Close"
          @click="dismiss()"
        />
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
