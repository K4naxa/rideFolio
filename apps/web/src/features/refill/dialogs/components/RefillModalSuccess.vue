<script setup lang="ts">
import type { Refill } from "@repo/validation";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";

const props = defineProps<{
  isNew: boolean;
  refill: Refill;
}>();
</script>

<template>
  <section class="gaps-md flex flex-col" data-cy="refill-success-view">
    <RefillDetailsSection :refill="props.refill" :animate-number="true" />
  </section>
</template>
