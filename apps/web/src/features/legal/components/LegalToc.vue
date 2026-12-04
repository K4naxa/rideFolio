<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { LegalSectionMeta } from "../legalContext.ts";

defineProps<{ sections: LegalSectionMeta[]; active: string | null }>();
</script>

<template>
  <nav aria-label="On this page">
    <p class="mono-label mb-3">On this page</p>
    <ol class="border-default space-y-px border-l">
      <li v-for="(s, i) in sections" :key="s.id">
        <RouterLink
          :to="{ hash: `#${s.id}` }"
          replace
          class="-ml-px flex gap-2 border-l py-1 pr-2 pl-3 text-[13px] leading-snug"
          :class="
            s.id === active
              ? 'border-primary text-highlighted font-medium'
              : 'text-muted hover:text-highlighted hover:border-accented border-transparent'
          "
          :aria-current="s.id === active ? 'location' : undefined"
        >
          <span class="mono-data text-dimmed w-4 shrink-0 text-right">{{ i + 1 }}</span>
          <span>{{ s.title }}</span>
        </RouterLink>
      </li>
    </ol>
  </nav>
</template>
