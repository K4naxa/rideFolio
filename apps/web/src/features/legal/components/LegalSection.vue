<script setup lang="ts">
/**
 * LegalSection — one numbered section of a legal document. Registers itself
 * with LegalPage for the table of contents; its number is its position.
 */
import { computed, onBeforeUnmount } from "vue";
import { useLegalContext } from "../legalContext.ts";

const props = defineProps<{ id: string; title: string }>();
const ctx = useLegalContext();

const existing = ctx.sections.findIndex((s) => s.id === props.id);
if (existing >= 0) ctx.sections.splice(existing, 1, { ...props });
else ctx.sections.push({ ...props });

onBeforeUnmount(() => {
  const i = ctx.sections.findIndex((s) => s.id === props.id);
  if (i >= 0) ctx.sections.splice(i, 1);
});

const number = computed(() => ctx.sections.findIndex((s) => s.id === props.id) + 1);
</script>

<template>
  <section :id="id" class="border-t border-default pt-9 pb-1 first:border-t-0 first:pt-0" :aria-labelledby="`${id}-h`">
    <h2 :id="`${id}-h`" class="flex items-baseline gap-3 text-xl text-highlighted">
      <span class="w-6 shrink-0 mono-data text-base font-medium text-dimmed">{{ number }}</span>
      {{ title }}
    </h2>
    <div class="legal-prose mt-3 sm:pl-9">
      <slot />
    </div>
  </section>
</template>
