<script setup lang="ts">
import type { TRefillForClient } from "@repo/validation";
import Icon from "@/components/icons/Icon.vue";
import { useModalStore } from "@/stores/modal.ts";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";

const props = defineProps<{
  isEditing: boolean;
  refill: TRefillForClient;
}>();

const modalStore = useModalStore();
</script>

<template>
  <section class="refill-success gaps-md flex flex-col" data-cy="refill-success-view">
    <!-- Confirmation marker -->
    <div class="flex items-center gap-2.5">
      <span
        class="bg-refill/10 text-refill ring-refill/12 inline-flex size-7 items-center justify-center rounded-full ring-1"
      >
        <Icon name="check" class="size-4" />
      </span>
      <span class="text-toned text-sm font-medium tracking-tight">
        {{ isEditing ? "Updated" : "Logged" }} successfully</span
      >
    </div>

    <RefillDetailsSection :refill="props.refill" :animate-number="true" />

    <!-- Actions -->
    <div class="flex justify-end gap-2">
      <UButton
        variant="subtle"
        color="neutral"
        size="lg"
        class="w-full justify-center"
        label="Done"
        @click="modalStore.onClose()"
      />
    </div>
  </section>
</template>
