<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue";
import type { ModalProps } from "@nuxt/ui";
import type { IconProps } from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { provideDrawerScope, useInsideDrawer } from "@/lib/composables/useDrawerNesting.ts";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

/**
 * ResponsiveDialog — a dialog for content without inputs: confirmations,
 * invitations, short multi-step prompts. Drawer on mobile, modal on desktop.
 *
 * Forms are overlay routes rendered in OverlayPage instead: a drawer fights the on-screen
 * keyboard, so forms get a full-screen page on mobile. The header here mirrors
 * that shell (eyebrow badge › title) so the two read as one family.
 *
 * Footer: put the secondary action first and the primary last. Desktop parks the
 * secondary on the left and the primary on the right; mobile stacks them full
 * width with the primary on top.
 */
const open = defineModel<boolean>("open");

const props = withDefaults(
  defineProps<{
    /** Shown after the eyebrow, and the dialog's accessible name. */
    title: string;
    /** Category label, e.g. "Group". */
    eyebrow?: string;
    eyebrowClass?: HTMLAttributes["class"];
    icon?: IconProps["name"];
    /** Extra classes for the desktop modal content, e.g. a max width. */
    contentClass?: HTMLAttributes["class"];
    /** False blocks closing by overlay click, Escape and swipe. */
    dismissible?: boolean;
  }>(),
  { dismissible: true },
);

/*
  `content` is the only hook into the dialog element: a fallthrough `aria-label`
  lands on the trigger instead. See ResponsiveDetails.
*/
const contentAttrs = computed(() => ({ "aria-label": props.title }) as unknown as ModalProps["content"]);

const isMobile = useIsMobile();
// Read before providing: inject resolves from the parent, so this is whether
// *this* dialog sits inside a drawer, not whether its own content does.
const insideDrawer = useInsideDrawer();
provideDrawerScope(isMobile);
</script>

<template>
  <!--
    `handle-only` for the same reason as ResponsiveDetails: without it vaul refuses to
    drag once any ancestor of the touch target is scrolled, which makes swipe-to-close
    feel broken on short scrollable bodies.
  -->
  <UDrawer
    v-if="isMobile"
    v-model:open="open"
    handle-only
    :nested="insideDrawer"
    :dismissible="props.dismissible"
    :content="contentAttrs"
    :ui="{
      header: 'flex items-center gap-2.5 w-full',
      body: 'py-0',
      footer: 'border-0 pt-4',
    }"
  >
    <slot name="trigger" />

    <template #header>
      <div class="flex min-w-0 items-center gap-2.5">
        <UBadge v-if="eyebrow" size="lg" :class="eyebrowClass" :label="eyebrow">
          <template #leading>
            <Icon v-if="icon" :name="icon" class="size-4" />
          </template>
        </UBadge>
        <UIcon v-if="eyebrow" :name="AppIcons.chevronRight" class="size-4 shrink-0 text-muted" />
        <span class="truncate text-sm font-semibold">{{ title }}</span>
      </div>
      <div v-if="$slots.actions" class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
      </div>
    </template>

    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer" #footer>
      <!-- Stacked, primary action on top: the thumb reaches the top button first. -->
      <div class="flex w-full flex-col-reverse gap-2 [&_button]:justify-center">
        <slot name="footer" />
      </div>
    </template>
  </UDrawer>

  <UModal
    v-else
    v-model:open="open"
    :dismissible="props.dismissible"
    :content="contentAttrs"
    :close="false"
    :ui="{
      content: cn('max-w-md divide-y-0', props.contentClass),
      overlay: 'backdrop-blur-sm',
      header: 'flex items-center gap-4 border-b-0 px-6 pt-5 pb-4',
      body: cn('px-6 py-0!', !$slots.footer && 'pb-6!'),
      // With two or more actions the first (secondary) is pushed left; a lone one sits right.
      footer: 'flex items-center justify-end gap-2 border-0 px-6 py-5 [&>*:first-child:not(:last-child)]:mr-auto',
    }"
  >
    <slot name="trigger" />

    <template #header>
      <div class="flex min-w-0 items-center gap-2">
        <UBadge v-if="eyebrow" size="lg" :class="eyebrowClass" :label="eyebrow">
          <template #leading>
            <Icon v-if="icon" :name="icon" class="size-4" />
          </template>
        </UBadge>
        <UIcon v-if="eyebrow" :name="AppIcons.chevronRight" class="size-4 shrink-0 text-muted" />
        <span class="truncate text-sm">{{ title }}</span>
      </div>
      <div class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <UButton
          v-if="props.dismissible"
          color="neutral"
          variant="ghost"
          :icon="AppIcons.close"
          aria-label="Close"
          @click="open = false"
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
