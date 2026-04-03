<script setup lang="ts">
import VehicleTypeIcon from "@/components/icons/VehicleTypeIcon.vue";
import { twMerge } from "tailwind-merge";
import type { ImageAsset } from "@repo/validation";
import Image from "@/components/files/images/Image.vue";
import { computed } from "vue";

const props = defineProps<{
  image?: ImageAsset | null;
  src?: string;
  type: string | null | undefined;
  imgShadow?: boolean;
  class?: string;
  hoverEffect?: boolean;
}>();

const imageClass = computed(() =>
  twMerge(
    "h-full w-full",
    props.hoverEffect ? "scale-100 transition-transform duration-500 group-hover:scale-105" : "",
  ),
);
</script>

<template>
  <div :class="twMerge('bg-muted group relative h-full w-full overflow-hidden rounded', props.class)">
    <Image v-if="props.image || props.src" :image="props.image" :src="props.src" :class="imageClass" />

    <div v-else class="grid h-full place-items-center rounded">
      <VehicleTypeIcon
        v-if="props.type"
        :type="props.type"
        class="text-muted-foreground stroke-muted-foreground size-1/2"
      />
    </div>
    <div v-if="props.imgShadow" class="iconBackground absolute inset-x-0 bottom-0 h-1/4" />
  </div>
</template>
