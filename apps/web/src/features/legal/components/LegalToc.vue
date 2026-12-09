<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { LegalSectionMeta } from "../legalContext.ts";

defineProps<{ sections: LegalSectionMeta[]; active: string | null }>();
</script>

<template>
  <nav aria-label="On this page">
    <p class="mb-3 mono-label">On this page</p>
    <ol class="space-y-px border-l border-default">
      <li v-for="(s, i) in sections" :key="s.id">
        <RouterLink
          :to="{ hash: `#${s.id}` }"
          replace
          class="-ml-px flex gap-2 border-l py-1 pr-2 pl-3 text-[13px] leading-snug"
          :class="
            s.id === active
              ? 'border-primary font-medium text-highlighted'
              : 'border-transparent text-muted hover:border-accented hover:text-highlighted'
          "
          :aria-current="s.id === active ? 'location' : undefined"
        >
          <span class="w-4 shrink-0 text-right mono-data text-dimmed">{{ i + 1 }}</span>
          <span>{{ s.title }}</span>
        </RouterLink>
      </li>
    </ol>
  </nav>
</template>
