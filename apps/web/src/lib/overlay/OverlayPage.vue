<script setup lang="ts">
/**
 * OverlayPage — the shell for every `presentation: "overlay"` route.
 *
 * One component, two adapters picked by viewport:
 * - Mobile: a full-screen page in normal document flow, so iOS scrolls a
 *   focused input into view itself. A sticky header carries the way out,
 *   since home-screen apps on iOS have no swipe-back.
 * - Desktop: a modal over the page the overlay was opened from.
 *
 * Callers supply content, the primary action in `#submit` and secondary ones
 * as `actions` data. `#submit` sits in the header's corner on mobile, where
 * the bottom of a long form is out of reach, and in the footer on desktop.
 * Back, close, the page behind and the motion all come from `overlayRoutes.ts`.
 * With `dirty`, every way out asks first (`useLeaveGuard`).
 */
import { computed, nextTick, onMounted, useTemplateRef } from "vue";
import type { RouteLocationRaw } from "vue-router";
import type { DropdownMenuItem, ModalProps } from "@nuxt/ui";
import type { HTMLAttributes } from "vue";
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useExtensionSafeDismiss } from "@/lib/composables/useExtensionSafeDismiss.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import UnsavedChangesDialog from "@/lib/overlay/UnsavedChangesDialog.vue";
import { useLeaveGuard } from "@/lib/overlay/useLeaveGuard.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    title: string;
    /** Shown under the title on desktop. */
    description?: string;
    /**
     * A category badge before the title, e.g. "Refill" for "New refill",
     * tinted with `eyebrowClass` and led by `icon`.
     */
    eyebrow?: string;
    eyebrowClass?: HTMLAttributes["class"];
    icon?: IconProps["name"];
    /**
     * What the mobile header's left chevron does. `"back"` (default) steps
     * back one page, for a page pushed inside the overlay; `"close"` leaves the
     * overlay, for a task like a form, which the user dismisses rather than
     * steps back from. The two look the same; the accessible name differs.
     */
    dismiss?: "back" | "close";
    /**
     * The page this one sits on inside the overlay, e.g. a settings section for
     * one of its forms. With it, leaving returns there (via history when
     * possible) instead of leaving the whole overlay.
     */
    backTo?: RouteLocationRaw;
    /** Extra classes for the desktop dialog, typically its width (`max-w-2xl`). */
    contentClass?: HTMLAttributes["class"];
    /**
     * Desktop modal slot classes for a bespoke layout, like the settings dialog.
     * Replaces `FORM_DIALOG_UI` (and `contentClass`) rather than merging with
     * it, so a custom layout starts from Nuxt UI's defaults.
     */
    ui?: ModalProps["ui"];
    /**
     * Secondary header actions, such as pin and delete. Data rather than a
     * slot, so each viewport can render them its own way: icon buttons with
     * tooltips on desktop, one ⋯ menu on mobile, where the header has room
     * for little beside the title and `#submit`. Each needs `label`, `icon`
     * and `onSelect`; `color` is optional.
     */
    actions?: DropdownMenuItem[];
    /**
     * Unsaved changes. While true, leaving by any route (‹, X, Esc, a click
     * outside, browser back) asks first, and closing the tab gets the
     * browser's own prompt. Clear it after a save so the form's own close
     * goes through (`useRecordForm`'s `markClean`).
     */
    dirty?: boolean;
  }>(),
  { dismiss: "back", actions: () => [] },
);

/*
  The desktop look of a form overlay (new refill, change email, …). Edit here
  to restyle all of them: no dividers, the title and fields share one column,
  the actions sit at the bottom right with an optional hint opposite. Field
  spacing inside a form is the form's own `gap`.
*/
const FORM_DIALOG_UI = {
  content: "divide-y-0",
  header: "min-h-0 items-start gap-4 px-6 pt-5 pb-0 sm:px-6",
  wrapper: "flex min-w-0 flex-1 flex-col gap-1.5",
  title: "flex min-w-0 items-center gap-2",
  body: "flex flex-col gap-4 px-6 py-5 sm:px-6 sm:py-5",
  footer: "gap-4 px-6 pt-0 pb-5 sm:px-6",
} satisfies ModalProps["ui"];

const modalUi = computed(
  () => props.ui ?? { ...FORM_DIALOG_UI, content: cn(FORM_DIALOG_UI.content, props.contentClass) },
);

const isMobile = useIsMobile();
const { back, close } = useOverlay();
const dismissGuard = useExtensionSafeDismiss();

function leave() {
  return props.backTo ? back(props.backTo) : close();
}

const leaveGuard = useLeaveGuard(() => props.dirty);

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
  <!--
    Sized with `dvh`, not `min-h-app` (svh): once a mobile browser hides its
    URL bar on scroll the window outgrows `100svh`, and a form shorter than
    the window would stop short of the bottom edge, showing the canvas under
    it. `dvh` follows the bar, so the page always reaches the bottom.
  -->
  <div
    v-if="isMobile"
    class="flex min-h-[calc(100dvh-var(--safe-area-top))] flex-1 flex-col surface-1 bottom-safe-area"
  >
    <!--
      Native nav-bar layout: the way out on the left, the title centered, the
      page's own controls on the right. Equal `1fr` side columns keep the title
      on center; it truncates before it crowds either side. Titles are short
      task names ("Edit note"), which leaves room for both sides.
    -->
    <header
      class="sticky top-(--sticky-top) z-20 grid min-h-14 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 border-b border-default surface-0 px-3 py-2"
    >
      <UButton
        variant="ghost"
        color="neutral"
        size="lg"
        class="justify-self-start"
        :icon="AppIcons.chevronLeft"
        :ui="{ leadingIcon: 'size-6' }"
        :aria-label="dismiss === 'close' ? 'Close' : 'Back'"
        @click="dismiss === 'close' ? leave() : back(backTo)"
      />

      <!--
        One line: the activity tile, then the title. The tile carries the
        record type in color and icon, the same pairing as timeline rows, so
        the eyebrow's text label is left to desktop. Decorative here: the
        title already names the task.

        The tile hangs off the title's left edge rather than sitting beside it
        in the flow, so the title's text, not tile and text together, is what
        lands on center. Equal padding on both sides makes room for it.
      -->
      <div :class="cn('flex min-w-0 justify-center', icon && 'px-9.5')">
        <div class="relative flex min-w-0 items-center">
          <span
            v-if="icon"
            aria-hidden="true"
            :class="
              cn(
                'absolute top-1/2 right-full mr-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-md',
                eyebrowClass,
              )
            "
          >
            <Icon :name="icon" class="size-4" />
          </span>

          <!--
          Focused only so screen readers start here; tabindex="-1" keeps it out
          of the Tab order, so it is never a keyboard stop and needs no focus
          ring. Without this, mobile browsers draw one on open and again when
          the phone is unlocked, as they restore focus to it.
        -->
          <h1 ref="heading" tabindex="-1" class="min-w-0 truncate text-lg font-semibold focus:outline-none">
            {{ title }}
          </h1>
        </div>
      </div>

      <div class="flex items-center justify-end gap-1">
        <ResponsiveDropdown v-if="actions.length" :title="title" :items="actions">
          <UButton variant="ghost" color="neutral" :icon="AppIcons.dotsVertical" aria-label="More actions" />
        </ResponsiveDropdown>
        <slot name="submit" />
      </div>

      <!-- Rounds the top of the page under the header, so it reads as a sheet. -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 top-full h-(--radius-xl) rounded-t-xl border border-b-0 border-default shadow-[0_0_0_100vmax_var(--ui-bg)] [clip-path:inset(0)]"
      />
    </header>

    <div class="flex flex-1 flex-col gap-4 px-5 py-4">
      <slot />
    </div>

    <footer v-if="$slots.footer" class="mt-auto grid gap-3 px-5 py-3 [&_button]:justify-center">
      <slot name="footer" />
    </footer>

    <UnsavedChangesDialog
      :open="leaveGuard.open.value"
      :subject="eyebrow?.toLowerCase()"
      @stay="leaveGuard.stay"
      @discard="leaveGuard.discard"
    />
  </div>

  <UModal
    v-else
    :open="true"
    :title="title"
    :description="description"
    :close="false"
    :content="dismissGuard"
    :ui="modalUi"
    @update:open="(open: boolean) => !open && leave()"
  >
    <template v-if="eyebrow" #title>
      <UBadge size="lg" :class="eyebrowClass" :label="eyebrow">
        <template v-if="icon" #leading>
          <Icon :name="icon" class="size-4" />
        </template>
      </UBadge>
      <UIcon :name="AppIcons.chevronRight" class="size-4 text-muted" />
      <span class="truncate text-sm">{{ title }}</span>
    </template>

    <template #actions>
      <div class="ml-auto flex shrink-0 items-center gap-1">
        <UTooltip v-for="action in actions" :key="action.label" :text="action.label">
          <UButton
            variant="ghost"
            :color="action.color ?? 'neutral'"
            :icon="action.icon"
            :aria-label="action.label"
            @click="action.onSelect?.($event)"
          />
        </UTooltip>
        <UButton color="neutral" variant="ghost" size="sm" :icon="AppIcons.close" aria-label="Close" @click="leave()" />
      </div>
    </template>

    <template #body>
      <slot />
      <UnsavedChangesDialog
        :open="leaveGuard.open.value"
        :subject="eyebrow?.toLowerCase()"
        @stay="leaveGuard.stay"
        @discard="leaveGuard.discard"
      />
    </template>

    <template v-if="$slots.footer || $slots.submit" #footer>
      <!-- The design parks a status line opposite the actions. -->
      <span v-if="$slots.hint" class="min-w-0 flex-1 mono-label leading-relaxed">
        <slot name="hint" />
      </span>
      <div class="ml-auto flex gap-2">
        <slot name="footer" />
        <slot name="submit" />
      </div>
    </template>
  </UModal>
</template>
