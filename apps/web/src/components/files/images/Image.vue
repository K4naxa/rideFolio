<script lang="ts">
// Module-level — runs once when the module is imported, shared across all instances.
const loadedUrls = new Set<string>();
</script>

<script setup lang="ts">
import { decode } from "blurhash";
import { computed, ref, watch, type HTMLAttributes } from "vue";
import type { ImageAsset } from "@repo/validation";

interface Props {
  /** Pass a ImageAsset to enable responsive srcset with all variants. */
  image?: ImageAsset | null;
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
  if (props.image) return (props.image.medium ?? props.image.thumbnail).url;
  return props.src ?? "";
});

/**
 * Nothing to load. Callers used to guard this themselves with `v-if="image || src"`
 * because rendering `<img src="">` fires an error and used to paint the error
 * state. Handling it here means every caller can render <Image> unconditionally.
 */
const hasSource = computed(() => Boolean(resolvedSrc.value));

const resolvedSrcset = computed(() => {
  if (!props.image) return undefined;
  // Profile images drop some variants (IMAGE_PRESETS), so list only what exists.
  const { thumbnail, medium, large, original } = props.image;
  return [thumbnail, medium, large, original].flatMap((v) => (v ? [`${v.url} ${v.width}w`] : [])).join(", ");
});

/*
  The browser picks a srcset entry before layout, from `sizes` alone; without it every
  image is treated as full-viewport and downloads the largest variant. `auto` lets a lazy
  image use its real rendered width (browsers that support it); the rest fall back to 100vw,
  so small images should pass their own `sizes`.
*/
const resolvedSizes = computed(() => props.sizes ?? (props.lazy ? "auto, 100vw" : "100vw"));

const resolvedBlurHash = computed(() => props.image?.blurHash ?? props.blurHash);
const resolvedWidth = computed(() => props.image?.width ?? props.width);
const resolvedHeight = computed(() => props.image?.height ?? props.height);

const hasError = ref(false);
const shouldAnimate = ref(true);
const isLoaded = ref(false);

/**
 * "No image yet" and "the image failed" get the same treatment: the design's
 * diagonal hatch. They are the same thing to the user — there is no picture —
 * and a broken-image icon or a red box is noise they can do nothing about.
 * This replaces a `bg-destructive/10` error box, which was the only red surface
 * in an app whose palette contains no red.
 *
 * Overlay something identifying (a vehicle type icon, initials) via the
 * `fallback` slot; the hatch is the surface, the slot is the meaning.
 */
const showFallback = computed(() => !hasSource.value || hasError.value);

watch(
  resolvedSrc,
  (src) => {
    hasError.value = false;
    if (loadedUrls.has(src)) {
      shouldAnimate.value = false;
      isLoaded.value = true;
    } else {
      shouldAnimate.value = true;
      isLoaded.value = false;
    }
  },
  { immediate: true },
);

const blurhashUrl = computed(() => {
  if (!resolvedBlurHash.value) return null;

  try {
    const width = 32;
    const aspectRatio = resolvedWidth.value && resolvedHeight.value ? resolvedWidth.value / resolvedHeight.value : 1;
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
  hasError.value = false;

  // If we already determined this was cached, no work needed — isLoaded is already true.
  if (!shouldAnimate.value) {
    isLoaded.value = true;
    loadedUrls.add(resolvedSrc.value);
    return;
  }

  // img.decode() waits until the image is fully decoded and ready to paint.
  await img.decode();

  // Wait for the next frame to ensure the decoded image has been composited.
  requestAnimationFrame(() => {
    isLoaded.value = true;
    loadedUrls.add(resolvedSrc.value);
  });
}

function handleError() {
  hasError.value = true;
  isLoaded.value = false;
  shouldAnimate.value = false;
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
    class="relative overflow-hidden"
    :class="props.class"
    :style="resolvedWidth && resolvedHeight ? { aspectRatio: `${resolvedWidth} / ${resolvedHeight}` } : undefined"
  >
    <!-- Blurhash placeholder -->

    <div
      v-if="!showFallback && shouldAnimate && resolvedBlurHash && blurhashUrl"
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
      v-if="hasSource"
      :src="resolvedSrc"
      :srcset="resolvedSrcset"
      :sizes="resolvedSrcset ? resolvedSizes : undefined"
      :alt="props.alt ?? props.image?.originalName"
      :loading="lazy ? 'lazy' : 'eager'"
      decoding="async"
      class="image-reveal relative"
      :class="[
        shouldAnimate ? 'can-animate' : '',
        props.objectFit === 'contain' ? 'max-h-full max-w-full' : 'h-full w-full',
        objectFitClass,
        isLoaded ? 'is-loaded' : '',
      ]"
      @load="handleLoad"
      @error="handleError"
    />

    <!--
      Fallback surface. Absolute when an <img> is present (so it covers a
      failed load); in flow when there is no source at all, since an absolute
      box inside a zero-height parent would render nothing.
    -->
    <div
      v-if="showFallback"
      class="hatch-surface grid place-items-center"
      :class="hasSource ? 'absolute inset-0' : 'h-full w-full'"
      :role="props.alt ? 'img' : undefined"
      :aria-label="props.alt || undefined"
      :aria-hidden="props.alt ? undefined : true"
    >
      <slot name="fallback" />
    </div>
  </div>
</template>

<style scoped>
.image-reveal {
  opacity: 0;
}

.image-reveal.can-animate {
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
