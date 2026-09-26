<script setup lang="ts">
import type { ImageAsset } from "@repo/validation";
import Image from "@/components/files/images/Image.vue";
import { cn, getInitials } from "@/lib/utils.ts";
import type { HTMLAttributes } from "vue";

const props = defineProps<{
  name?: string;
  image?: ImageAsset | null;

  class?: HTMLAttributes["class"];
  classFallback?: HTMLAttributes["class"];
}>();
</script>

<template>
  <!-- Same pattern as VehicleAvatar: `Image` paints the hatch when there is no picture
       (or it fails), and the initials sit on top of it via the fallback slot. -->
  <div :class="cn('bg-muted relative size-10 shrink-0 overflow-hidden rounded-lg', props.class)">
    <Image :image="props.image" sizes="80px" :alt="props.name || 'User avatar'" class="size-full">
      <template #fallback>
        <span :class="cn('text-muted text-xs font-medium', props.classFallback)">
          {{ getInitials(props.name).toUpperCase() }}
        </span>
      </template>
    </Image>
  </div>
</template>
