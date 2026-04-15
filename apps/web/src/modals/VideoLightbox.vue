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
import { type HTMLAttributes, ref, watch } from "vue";

const props = defineProps<{
  src: string;
  alt?: string;
  class?: HTMLAttributes["class"];
}>();

const videoRef = ref<HTMLVideoElement | null>(null);
const isOpen = ref(false);

watch(isOpen, (open) => {
  if (!open && videoRef.value) {
    videoRef.value.pause();
  }
});
</script>

<template>
  <Dialog v-model:open="isOpen" v-slot="{ close }">
    <DialogTrigger as="div" :class="props.class">
      <slot />
    </DialogTrigger>

    <DialogContent
      class="inset-0 top-0 left-0 flex max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center border-none bg-transparent p-0 shadow-none"
    >
      <DialogHeader class="sr-only">
        <DialogTitle>Video preview</DialogTitle>
        <DialogDescription>You can view the video preview here</DialogDescription>
      </DialogHeader>

      <div class="relative w-[90vw] max-w-3xl overflow-hidden rounded">
        <video
          ref="videoRef"
          :src="src"
          controls
          autoplay
          class="w-full rounded"
          :aria-label="alt ?? 'Video preview'"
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
