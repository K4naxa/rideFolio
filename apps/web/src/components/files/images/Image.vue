<script setup lang="ts">
import { decode } from "blurhash";
import { computed, ref, watch, type HTMLAttributes } from "vue";
import { twMerge } from "tailwind-merge";
import Icon from "@/components/icons/Icon.vue";
import type { ImageAsset } from "@repo/validation";

interface Props {
  /** Pass a ImageAsset to enable responsive srcset with all variants. */
  image?: ImageAsset;
  /** Fallback single src — used when no ImageAsset is available (e.g., local object URLs). */
  src?: string;
  /** The size attribute for srcset. Defaults to 100 vw. */
  sizes?: string;
  blurHash?: string | null;
  alt?: string;
  class?: HTMLAttributes["class"];
  objectFit?: "cover" | "contain" | "fill" | "none" | "scale-down";
  lazy?: boolean;
  width?: number | null;
  height?: number | null;
}

const props = withDefaults(defineProps<Props>(), {
  objectFit: "cover",
  lazy: true,
});

const resolvedSrc = computed(() => {
  if (props.image) return props.image.medium.url;
  return props.src ?? "";
});

const resolvedSrcset = computed(() => {
  if (!props.image) return undefined;
  const { thumbnail, medium, large, original } = props.image;
  return [
    `${thumbnail.url} ${thumbnail.width}w`,
    `${medium.url} ${medium.width}w`,
    `${large.url} ${large.width}w`,
    `${original.url} ${original.width}w`,
  ].join(", ");
});

const resolvedBlurHash = computed(() => props.image?.blurHash ?? props.blurHash);
const resolvedWidth = computed(() => props.image?.original.width ?? props.width);
const resolvedHeight = computed(() => props.image?.original.height ?? props.height);

const isLoaded = ref(false);
const hasError = ref(false);

watch(
  resolvedSrc,
  () => {
    isLoaded.value = false;
    hasError.value = false;
  },
);

const blurhashUrl = computed(() => {
  if (!resolvedBlurHash.value) return null;

  try {
    const width = 32;
    const aspectRatio =
      resolvedWidth.value && resolvedHeight.value ? resolvedWidth.value / resolvedHeight.value : 1;
    const height = Math.round(width / aspectRatio);
    const pixels = decode(resolvedBlurHash.value, width, height);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const imageData = ctx.createImageData(width, height);
    imageData.data.set(pixels);
    ctx.putImageData(imageData, 0, 0);

    return canvas.toDataURL();
  } catch {
    return null;
  }
});

async function handleLoad(event: Event) {
  const img = event.target as HTMLImageElement;

  // img.decode() waits until the image is fully decoded and ready to paint.
  // @load fires when data is ready, but the browser may not have composited
  // the pixels yet — starting a transition before paint means the first
  // ~150ms animates an invisible image.
  await img.decode();

  // Wait for the next frame to ensure the decoded image has been composited.
  requestAnimationFrame(() => {
    isLoaded.value = true;
    hasError.value = false;
  });
}

function handleError() {
  hasError.value = true;
  isLoaded.value = false;
}

const objectFitClass = computed(() => {
  const map: Record<string, string> = {
    contain: "object-contain",
    fill: "object-fill",
    none: "object-none",
    "scale-down": "object-scale-down",
  };
  return map[props.objectFit] ?? "object-cover";
});
</script>

<template>
  <div
    :class="twMerge('relative overflow-hidden', props.class)"
    :style="
      resolvedWidth && resolvedHeight ? { aspectRatio: `${resolvedWidth} / ${resolvedHeight}` } : undefined
    "
  >
    <!-- Blurhash placeholder -->

    <div
      v-if="resolvedBlurHash && blurhashUrl"
      class="absolute inset-0 scale-105 blur-sm"
      :style="{
        backgroundImage: `url(${blurhashUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }"
      aria-hidden="true"
    />

    <!-- Image -->
    <img
      :src="resolvedSrc"
      :srcset="resolvedSrcset"
      :sizes="resolvedSrcset ? (props.sizes ?? '100vw') : undefined"
      :alt="props.alt ?? ''"
      :loading="lazy ? 'lazy' : 'eager'"
      decoding="async"
      :class="[
        'image-reveal relative',
        props.objectFit === 'contain' ? 'max-h-full max-w-full' : 'h-full w-full',
        objectFitClass,
        isLoaded ? 'is-loaded' : '',
      ]"
      @load="handleLoad"
      @error="handleError"
    />

    <!-- Error fallback -->
    <div
      v-if="hasError"
      class="bg-destructive/10 text-muted-foreground absolute inset-0 flex items-center justify-center"
    >
      <Icon name="error" class="size-4" />
    </div>
  </div>
</template>

<style scoped>
.image-reveal {
  opacity: 0;
  transition: opacity 200ms ease-in;
}

.image-reveal.is-loaded {
  opacity: 1;
  filter: blur(0px);
}

@media (prefers-reduced-motion: reduce) {
  .image-reveal {
    transition-duration: 0ms;
  }
}
</style>
