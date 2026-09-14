<script setup lang="ts">
/**
 * ResponsiveTooltip — an explanation attached to a control, in whichever form
 * the pointer can actually use.
 *
 * WHY NOT UTooltip
 * Hover does not exist on touch, so a hover tooltip is invisible to half the
 * users. This splits by input instead: a popover on desktop, a drawer on
 * mobile. Both open on *activation* rather than hover, so keyboard and touch
 * reach the same content a mouse does.
 *
 * USE IT FOR
 *  - "What am I looking at?" explanations hung off an info affordance
 *  - Secondary detail that would bloat the surface if rendered inline
 *
 * DO NOT USE IT FOR
 *  - Anything the user must read to complete a task. This content is opt-in by
 *    definition; required information belongs on the surface.
 *  - Decisions. Use AlertDialog, which has the confirm/cancel affordances.
 *
 * NESTING
 * Set `nested` when the trigger already sits inside a drawer — Vaul stacks the
 * two rather than fighting over the drag handle.
 */
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = withDefaults(
  defineProps<{
    /** Heading for the drawer, and a mono label above the popover's content. */
    title?: string;
    /** True when the trigger is rendered inside another drawer. */
    nested?: boolean;
    /** Extra classes for the popover's content panel. */
    contentClass?: string;
  }>(),
  { nested: false },
);

const open = defineModel<boolean>("open", { default: false });
const isMobile = useIsMobile();
</script>

<template>
  <UPopover v-if="!isMobile" v-model:open="open" :ui="{ content: `p-3.5 max-w-xs ${props.contentClass ?? ''}` }">
    <slot name="trigger">
      <UButton
        tabindex="-1"
        variant="ghost"
        aria-label="More information"
        color="neutral"
        size="xs"
        square
        :icon="AppIcons.help"
        class="size-5 p-1 text-muted [&_svg]:size-3"
      />
    </slot>

    <template #content>
      <p v-if="props.title" class="mono-label mb-2.5">{{ props.title }}</p>
      <slot />
    </template>
  </UPopover>

  <UDrawer v-else v-model:open="open" :title="props.title" :nested="props.nested" handle-only :ui="{ body: 'pb-6' }">
    <slot name="trigger">
      <UButton
        variant="ghost"
        color="neutral"
        size="xs"
        square
        :icon="AppIcons.help"
        class="size-5 p-1 text-muted [&_svg]:size-3.5"
      />
    </slot>

    <template #body>
      <slot />
    </template>
  </UDrawer>
</template>
