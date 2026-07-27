<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import { cn } from "@/lib/utils.ts";

/**
 * `solid` and `glass` are the hero's on-photo chips from canvas 2a: ink on
 * bone for the identity anchor (the plate), translucent white for anything
 * secondary. They use static ramp values rather than theme tokens on purpose —
 * these sit on the hero's ink scrim, which does not change between light and
 * dark mode, so a token-driven colour would invert into the background.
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
  solid: `${CHIP} bg-bone-300 hover:bg-bone-200 text-ash-950`,
  glass: `${CHIP} bg-white/10 hover:bg-white/20 text-ash-100`,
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
