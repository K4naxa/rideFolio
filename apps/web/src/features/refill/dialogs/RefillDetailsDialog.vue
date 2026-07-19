<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useRefillByIdQuery } from "@/features/refill/queries/refill-queries.ts";
import { computed } from "vue";
import ResponsiveModal from "@/components/ResponsiveModal.vue";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "refillDetails");
const refillId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "refillDetails") modalStore.onClose();
}

const { data: refill, isLoading } = useRefillByIdQuery(refillId);

function handleEdit() {
  if (!refill.value) return;
  modalStore.onOpen("createRefill", refill.value.id);
}
</script>

<template>
  <ResponsiveModal
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Fuel refill"
    icon="refill"
    icon-type="refill"
    content-class="max-w-lg"
    :vehicleId="refill?.vehicleId"
    :date="refill?.date"
  >
    <template #actions>
      <UButton variant="ghost" color="neutral" aria-label="Edit refill" @click="handleEdit">
        <Icon name="edit" />
      </UButton>
    </template>

    <!-- Loading -->
    <template #body>
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
        <span class="text-muted-foreground text-sm">Loading details...</span>
      </div>

      <template v-else-if="refill">
        <RefillDetailsSection :refill="refill" />

        <!-- Logged by -->
      </template>
    </template>
  </ResponsiveModal>
</template>
