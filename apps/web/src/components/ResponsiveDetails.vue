<script setup lang="ts">
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { computed } from "vue";
import type { ModalProps } from "@nuxt/ui";

const isMobile = useIsMobile();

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
const contentAttrs = computed(
  () => ({ "aria-label": props.title }) as unknown as ModalProps["content"],
);
</script>

<template>
  <!--  MobileView-->
  <UDrawer
    v-if="isMobile"
    v-model:open="open"
    :content="contentAttrs"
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
    :content="contentAttrs"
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
