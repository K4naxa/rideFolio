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

const props = defineProps<{
  src: string;
  blurhash: string | null;
  alt?: string;
  width: number | null;
  height: number | null;
  class?: HTMLAttributes["class"];
}>();

const { width: viewportW, height: viewportH } = useWindowSize();

// Calculate the rendered size: fit the natural dimensions within 90vw x 90vh
const containerStyle = computed(() => {
  if (!props.width || !props.height) return {};

  const maxW = viewportW.value * 0.9;
  const maxH = viewportH.value * 0.9;
  const scale = Math.min(maxW / props.width, maxH / props.height, 1);

  return {
    width: `${Math.round(props.width * scale)}px`,
    height: `${Math.round(props.height * scale)}px`,
  };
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
          :src
          :blurHash="props.blurhash"
          :width="props.width"
          :height="props.height"
          :alt="alt ?? 'Image preview'"
        />
      </div>

      <button
        class="bg-background/80 hover:bg-background fixed top-4 right-4 z-50 flex size-9 items-center justify-center rounded-full backdrop-blur-sm transition-colors"
        aria-label="Close preview"
        @click="close"
      >
        <Icon name="close" class="size-4" />
      </button>
    </DialogContent>
  </Dialog>
</template>
