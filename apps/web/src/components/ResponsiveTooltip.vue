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
 * Inside a drawer the mobile drawer must be `nested` so Vaul stacks the two
 * rather than fighting over the drag handle — and outside one, `nested` throws.
 * The same trigger can land in both (the refill hero is in the details drawer
 * and on the full-page success view), so this reads the enclosing drawer from
 * `useInsideDrawer` rather than trusting the caller. `nested` still overrides.
 */
import { computed } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useInsideDrawer } from "@/lib/composables/useDrawerNesting.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = withDefaults(
  defineProps<{
    /** Heading for the drawer, and a mono label above the popover's content. */
    title?: string;
    /** Force drawer nesting on or off. Omit to follow the enclosing drawer. */
    nested?: boolean;
    /** Extra classes for the popover's content panel. */
    contentClass?: string;
  }>(),
  // `undefined`, not `false`: a boolean prop with no default is cast to `false`,
  // which would make "omitted" indistinguishable from an explicit opt-out.
  { nested: undefined },
);

const open = defineModel<boolean>("open", { default: false });
const isMobile = useIsMobile();
const insideDrawer = useInsideDrawer();
const nested = computed(() => props.nested ?? insideDrawer.value);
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

  <UDrawer v-else v-model:open="open" :title="props.title" :nested="nested" handle-only :ui="{ body: 'pb-6' }">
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
