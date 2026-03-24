<script setup lang="ts">
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import Icon from "@/components/icons/Icon.vue";
import type { HTMLAttributes } from "vue";

const props = defineProps<{
  url: string;
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <Dialog v-slot="{ close }">
    <DialogTrigger as="div" :class="props.class">
      <slot />
    </DialogTrigger>

    <DialogContent
      class="inset-0 flex max-w-none translate-x-0 translate-y-0 items-center justify-center border-none bg-transparent p-0 shadow-none"
    >
      <img
        :src="props.url"
        alt="Image"
        class="max-h-[90vh] max-w-[90vw] cursor-pointer object-contain"
        @click="close"
      />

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
