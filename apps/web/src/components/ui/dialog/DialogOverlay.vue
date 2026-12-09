<script setup lang="ts">
import type { DialogOverlayProps } from "reka-ui";
import { DialogOverlay } from "reka-ui";
import { type HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";

const props = defineProps<DialogOverlayProps & { class?: HTMLAttributes["class"] }>();

const delegatedProps = reactiveOmit(props, "class");
</script>

<template>
  <DialogOverlay
    data-slot="dialog-overlay"
    v-bind="delegatedProps"
    :class="[
      'fixed inset-0 z-50 grid h-dvh place-items-center bg-black/50 backdrop-blur-md data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
      props.class,
    ]"
  >
    <slot />
  </DialogOverlay>
</template>
