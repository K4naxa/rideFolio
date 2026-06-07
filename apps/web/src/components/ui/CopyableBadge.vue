<script setup lang="ts">
import { useClipboard } from "@vueuse/core";

const props = defineProps<{
  value: string | number;
  /** Used for the accessible label, e.g. "Make" → "Copy Make" */
  label?: string;
}>();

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
    class="cursor-pointer transition-colors"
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
