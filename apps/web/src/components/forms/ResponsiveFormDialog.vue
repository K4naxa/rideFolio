<!-- ResponsiveFormDialog.vue -->
<script setup lang="ts">
import { type IconProps } from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useExtensionSafeDismiss } from "@/lib/composables/useExtensionSafeDismiss";
import type { HTMLAttributes } from "vue";
import { type LogIconType } from "@/components/icons/LogTypeIcon.vue";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const open = defineModel<boolean>("open");

/** Class overrides merged over this component's own defaults, per surface slot. */
type UiOverrides = Partial<
  Record<"content" | "header" | "wrapper" | "title" | "body" | "footer", HTMLAttributes["class"]>
>;

interface Props {
  title: string;
  /**
   * Mono label above the title — the kind of entry ("Refill", "Maintenance").
   * Keep it to the noun; the title says what is happening to it.
   */
  eyebrow?: string;
  description?: string;
  /** Optional icon shown next to the title */
  icon?: IconProps["name"];
  iconType?: LogIconType;
  /** Extra classes applied to the desktop modal content */
  contentClass?: HTMLAttributes["class"];
  hideFooter?: boolean;
  /** Remove body padding so slotted content can fill the surface edge-to-edge. */
  bleed?: boolean;
  /**
   * Label for the mobile header's primary action. Desktop keeps its own footer
   * buttons — this is only the page shell's single top-right action.
   */
  submitLabel?: string;
  /** `data-cy` for the mobile submit, so e2e can address it like the desktop one. */
  submitDataCy?: string;
  /** Per-slot class overrides, merged after the defaults. */
  ui?: UiOverrides;
}

const props = withDefaults(defineProps<Props>(), { submitLabel: "Save" });
const emit = defineEmits<{
  (e: "close"): void;
  /** Mobile only: the header action was pressed. Callers submit their own form. */
  (e: "submit"): void;
}>();

function handleOpenChange(value: boolean) {
  if (!value) emit("close");
}

const isMobile = useIsMobile();
const dismissGuard = useExtensionSafeDismiss();
</script>

<template>
  <!--
    MOBILE — a full-screen page, per design canvas 3a / turn 4.

    The drawer is gone: no scrim, no grab handle, no rounded top, no truncated
    sheet. Nothing here is `position: fixed`, which is what lets iOS scroll a
    focused input into view by itself.

    `open` gates it because these dialogs are mounted permanently in App.vue —
    without the check every one of them renders its page into the document at
    once. When a form owns a route the gate is trivially true and the router is
    what decides.
  -->
  <div v-if="isMobile && open" class="bg-background flex min-h-svh flex-1 flex-col">
    <header
      class="border-default bg-background sticky top-0 z-20 flex items-center gap-2.5 border-b px-5 pt-2.5 pb-3.5"
    >
      <!-- Back, not close: a page is left, not dismissed. -->
      <UButton
        variant="ghost"
        color="neutral"
        square
        class="-ml-3 size-11 shrink-0"
        aria-label="Back"
        @click="emit('close')"
      >
        <Icon name="chevronLeft" class="size-5" />
      </UButton>

      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <AppMonoLabel v-if="eyebrow || $slots.eyebrow" tone="primary">
          <slot name="eyebrow">{{ eyebrow }}</slot>
        </AppMonoLabel>

        <slot name="title">
          <h1 class="text-highlighted truncate text-lg leading-none font-semibold tracking-tight">
            {{ title }}
          </h1>
        </slot>
      </div>

      <!--
        The design parks a `⋯` overflow here. We keep the same slot, then put
        the primary action to its right — the one thing you came to this page
        to do stays reachable with the thumb that is already on the screen.
      -->
      <div class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <slot name="headerActions" />

        <slot v-if="!hideFooter" name="submit">
          <UButton
            color="primary"
            variant="solid"
            :label="submitLabel"
            :data-cy="submitDataCy"
            loadingAuto
            @click="emit('submit')"
          />
        </slot>
      </div>
    </header>

    <div :class="cn('flex flex-1 flex-col gap-4 px-5 pt-[18px] pb-6', bleed && 'gap-0 p-0')">
      <slot />
    </div>

    <!--
      Design 3a's derived strip. It pins the number you are actually logging
      (total, consumption) to the bottom edge so it stays readable while the
      body scrolls. Opt-in: no `hint` slot, no strip.
    -->
    <div
      v-if="$slots.hint"
      class="border-default bg-elevated sticky bottom-0 flex items-center justify-between gap-3 border-t px-5 py-3"
    >
      <slot name="hint" />
    </div>
  </div>

  <!-- DESKTOP — unchanged; canvases 2a–2j keep the modal. -->
  <UModal
    v-else
    v-model:open="open"
    @update:open="handleOpenChange"
    :title="title"
    :description="description"
    :ui="{
      content: cn('max-w-xl', props.contentClass, bleed && 'overflow-hidden', props.ui?.content),
      overlay: 'bg-black/30 backdrop-blur-sm',
      header: cn('flex items-start gap-4 border-b border-default px-6 pt-5 pb-4', props.ui?.header),
      wrapper: cn('flex min-w-0 flex-1 flex-col gap-1.5', props.ui?.wrapper),
      title: cn('flex min-w-0 flex-col ', props.ui?.title),
      body: bleed ? 'p-0' : cn('px-6 py-5', props.ui?.body),
      footer: cn('flex items-center gap-4  border-default px-6 py-4', props.ui?.footer),
    }"
    :content="dismissGuard"
    :close="false"
  >
    <template #title>
      <AppMonoLabel v-if="eyebrow || $slots.eyebrow" tone="primary">
        <slot name="eyebrow">{{ eyebrow }}</slot>
      </AppMonoLabel>

      <span class="flex min-w-0 items-center gap-2">
        <slot name="title">
          <span class="truncate">{{ title }}</span>
        </slot>
      </span>
    </template>

    <template #actions>
      <div class="ml-auto flex shrink-0 items-start gap-1">
        <slot name="actions" />
        <slot name="headerActions" />
        <UButton
          color="neutral"
          variant="ghost"
          :icon="AppIcons.close"
          aria-label="Close"
          @click="open = false"
        />
      </div>
    </template>

    <!--      Content -->
    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer && !hideFooter" #footer>
      <!-- The design parks a status line opposite the actions; without one the
           buttons keep the right edge to themselves. -->
      <span v-if="$slots.hint" class="mono-label min-w-0 flex-1 leading-relaxed">
        <slot name="hint" />
      </span>

      <div class="ml-auto flex gap-2">
        <slot name="footer" />
      </div>
    </template>
  </UModal>
</template>
