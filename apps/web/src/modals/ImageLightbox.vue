<script setup lang="ts">
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Icon from "@/components/icons/Icon.vue";
import { computed, type HTMLAttributes } from "vue";
import { useWindowSize } from "@vueuse/core";
import Image from "@/components/files/images/Image.vue";
import type { ImageAsset } from "@repo/validation";

const props = defineProps<{
  /** Pass a ImageAsset for responsive variant selection. */
  image?: ImageAsset;
  /** Fallback single src — used when no ImageAsset is available. */
  src?: string;
  blurhash?: string | null;
  alt?: string;
  width?: number | null;
  height?: number | null;
  class?: HTMLAttributes["class"];
}>();

// The largest stored version, so the lightbox never upscales past what exists.
const resolvedWidth = computed(() => props.image?.width ?? props.width ?? null);
const resolvedHeight = computed(() => props.image?.height ?? props.height ?? null);

const { width: viewportW, height: viewportH } = useWindowSize();

// Calculate the rendered size: fit the natural dimensions within 90vw x 90vh
const containerStyle = computed(() => {
  if (!resolvedWidth.value || !resolvedHeight.value) return {};

  const maxW = viewportW.value * 0.9;
  const maxH = viewportH.value * 0.9;
  const scale = Math.min(maxW / resolvedWidth.value, maxH / resolvedHeight.value, 1);

  return {
    width: `${Math.round(resolvedWidth.value * scale)}px`,
    height: `${Math.round(resolvedHeight.value * scale)}px`,
  };
});

// Tell the browser the exact rendered CSS pixel width so srcset picks the right variant
const imageSizes = computed(() => {
  if (!resolvedWidth.value || !resolvedHeight.value) return undefined;

  const maxW = viewportW.value * 0.9;
  const maxH = viewportH.value * 0.9;
  const scale = Math.min(maxW / resolvedWidth.value, maxH / resolvedHeight.value, 1);

  return `${Math.round(resolvedWidth.value * scale)}px`;
});
</script>

<template>
  <Dialog v-slot="{ close }">
    <DialogTrigger as="div" :class="props.class">
      <slot />
    </DialogTrigger>

    <DialogContent
      class="inset-0 top-0 left-0 flex max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center border-none bg-transparent p-0 shadow-none"
    >
      <dialog-header class="sr-only">
        <DialogTitle>Image preview</DialogTitle>
        <DialogDescription>You can view the image preview here</DialogDescription>
      </dialog-header>
      <!--      Image container-->
      <div class="relative overflow-hidden rounded" :style="containerStyle" @click="close">
        <Image
          :image="props.image"
          :src="props.src"
          :sizes="imageSizes"
          :blurHash="props.blurhash"
          :width="props.width"
          :height="props.height"
          :alt="alt ?? 'Image preview'"
          :lazy="false"
        />
      </div>

      <button
        class="fixed top-4 right-4 z-50 flex size-9 items-center justify-center rounded-full bg-default/80 backdrop-blur-sm transition-colors hover:bg-default"
        aria-label="Close preview"
        @click="close"
      >
        <Icon name="close" class="size-4" />
      </button>
    </DialogContent>
  </Dialog>
</template>
