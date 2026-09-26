<script setup lang="ts">
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { provideDrawerScope } from "@/lib/composables/useDrawerNesting.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { computed } from "vue";
import type { ModalProps } from "@nuxt/ui";

const isMobile = useIsMobile();
provideDrawerScope(isMobile);

const open = defineModel<boolean>("open");
const props = defineProps<{
  desktopContentClass?: string;
  /**
   * Accessible name for the dialog. Callers fill the whole header through the
   * `header` slot, which leaves reka's title element empty — so without this
   * the dialog is announced, and matched by role queries, unnamed.
   */
  title?: string;
}>();

/*
  `content` is the only hook into the dialog element: a fallthrough `aria-label`
  lands on the trigger instead. It is typed as reka's `DialogContentProps`,
  which declares no ARIA attributes even though they do reach the element.
*/
const contentAttrs = computed(() => ({ "aria-label": props.title }) as unknown as ModalProps["content"]);
</script>

<template>
  <!--  MobileView-->
  <!--
    `handle-only` is load-bearing, not a style choice. Without it vaul gates every drag
    through `shouldDrag`, which walks the ancestors of the touch target and refuses to
    drag as soon as one of them has `scrollTop !== 0` — then stamps a 100ms scroll lock
    that swallows the rest of the gesture. The body only has to be a few pixels
    scrollable for swipe-to-close to feel broken, and on Android the bottom safe-area
    inset is charged against the content's `max-height`, so it reliably is.
  -->
  <UDrawer
    v-if="isMobile"
    v-model:open="open"
    handle-only
    :content="contentAttrs"
    :ui="{
      header: 'items-start justify-between w-full ',
      body: 'py-0',
      footer: 'border-0',
    }"
  >
    <slot name="trigger" />

    <template #header>
      <slot name="header" />

      <div class="ml-auto flex gap-2 items-start">
        <slot name="actions" />
      </div>
    </template>

    <template #body>
      <slot name="body" />
    </template>
    <template #footer v-if="$slots.footer">
      <slot name="footer" />
    </template>
  </UDrawer>

  <!--  Desktop view-->
  <UModal
    v-else
    v-model:open="open"
    :content="contentAttrs"
    :ui="{ footer: 'justify', content: 'divide-y-0', body: 'pt-0!' }"
  >
    <slot name="trigger" />

    <template #header>
      <slot name="header" />
      <div class="ml-auto flex gap-2 items-start">
        <slot name="actions" />
        <UButton variant="ghost" size="sm" color="info" class="ml-4" @click="open = false" :icon="AppIcons.close" />
      </div>
    </template>

    <template #body>
      <slot name="body" />
    </template>

    <template #footer v-if="$slots.footer">
      <slot name="footer" />
    </template>
  </UModal>
</template>

<style scoped></style>
