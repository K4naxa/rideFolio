<script setup lang="ts">
/**
 * VehicleAvatar — a vehicle's picture, or the hatch stand-in when there isn't one.
 *
 * The empty and failed states are not handled here any more. `Image` owns both
 * and paints the design's `hatch-surface` for each, so this component only
 * supplies what goes *on top* of that surface: the vehicle's type glyph.
 *
 * Sizing comes entirely from `class` — the component fills whatever box you
 * give it, so pass the dimensions on the caller side.
 */
import VehicleTypeIcon from "@/components/icons/VehicleTypeIcon.vue";
import type { ImageAsset } from "@repo/validation";
import Image from "@/components/files/images/Image.vue";
import { computed } from "vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  image?: ImageAsset | null;
  src?: string;
  /** Drives the glyph shown over the hatch. Pass `null` for bare texture. */
  type: string | null | undefined;
  alt?: string;
  /** Rendered width for srcset, e.g. "48px". Pass it on small avatars; the default assumes full width. */
  sizes?: string;
  class?: string;
  hoverEffect?: boolean;
}>();

const imageClass = computed(() =>
  cn(
    "h-full w-full",
    props.hoverEffect ? "scale-100 transition-transform duration-500 group-hover:scale-105" : "",
  ),
);
</script>

<template>
  <!-- `bg-muted` is the base *while an image loads* — the <img> fades in from
       opacity 0, so without it a transparent gap shows through. The hatch
       fallback is opaque and covers it whenever there is no image at all. -->
  <div
    :class="
      cn('bg-muted group relative h-full w-full overflow-hidden rounded @container', props.class)
    "
  >
    <Image :image="props.image" :src="props.src" :sizes="props.sizes" :alt="props.alt" :class="imageClass">
      <template #fallback>
        <VehicleTypeIcon
          v-if="props.type"
          :type="props.type"
          class="text-dimmed size-1/2 @md:size-1/3"
        />
      </template>
    </Image>
  </div>
</template>
