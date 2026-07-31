<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import { cn } from "@/lib/utils.ts";

/**
 * `solid` and `glass` are the hero's on-photo chips: the identity anchor (the
 * plate) and anything secondary beside it.
 *
 * Both flip with the mode, because the scrim they sit on does too (see
 * `hero-scrim` in main.css). The canvases invert them the same way the rest of
 * the surface stack inverts — the plate is bone-on-ink where the ground is ink
 * and ink-on-paper where it is paper, so it stays the strongest mark available
 * against whatever is behind it. The translucent chip likewise veils with white
 * on the dark ground and with ink on the light one.
 */
type Tone = "default" | "solid" | "glass";

const props = withDefaults(
  defineProps<{
    value: string | number;
    /** Used for the accessible label, e.g. "Make" → "Copy Make" */
    label?: string;
    tone?: Tone;
  }>(),
  { tone: "default" },
);

/**
 * The badge theme in vite.config.ts already supplies `font-mono uppercase
 * tracking-widest`, so a tone only has to state colour and metrics. The canvas
 * chip is 10px on 6/8px padding, which is a step tighter than UBadge's `sm`.
 */
const CHIP = "text-2xs px-2 py-1.5 leading-none";

const TONE: Record<Tone, string> = {
  default: "",
  solid: `${CHIP} bg-ash-900 hover:bg-ash-800 text-ash-50 dark:bg-bone-300 dark:hover:bg-bone-200 dark:text-ash-950`,
  glass: `${CHIP} text-default bg-ash-950/12 hover:bg-ash-950/20 dark:bg-white/10 dark:hover:bg-white/20`,
};

// `copied` is scoped to this instance and flips back to false on its own
// after `copiedDuring` ms — no manual timer needed.
const { copy, copied, isSupported } = useClipboard({ copiedDuring: 1500 });

function handleCopy() {
  if (!isSupported.value) return;
  copy(String(props.value));
}
</script>

<template>
  <UBadge
    as="button"
    type="button"
    variant="soft"
    size="lg"
    color="neutral"
    :class="cn('cursor-pointer transition-colors', TONE[props.tone])"
    :aria-label="label ? `Copy ${label}` : 'Copy value'"
    @click="handleCopy"
  >
    <Transition name="copy-swap" mode="out-in">
      <span v-if="copied" key="copied" class="flex items-center gap-1">
        <UIcon name="i-lucide-copy" class="size-3" />
        Copied
      </span>
      <span v-else key="value">{{ value }}</span>
    </Transition>
  </UBadge>
</template>

<style scoped>
.copy-swap-enter-active,
.copy-swap-leave-active {
  transition:
    opacity 150ms ease,
    transform 150ms ease;
}

.copy-swap-enter-from,
.copy-swap-leave-to {
  opacity: 0;
  transform: translateY(2px);
}
</style>
