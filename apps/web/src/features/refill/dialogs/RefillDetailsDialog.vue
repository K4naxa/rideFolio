<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { useRefill } from "@/features/refill/queries/refill-queries.ts";
import { computed } from "vue";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";
import { formatDate, formatTime } from "@/lib/utils/date.ts";
import RefillDetailsHero from "@/features/refill/dialogs/components/RefillDetailsHero.vue";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "refillDetails");
const refillId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "refillDetails") modalStore.onClose();
}

const { data: refill, isLoading } = useRefill(refillId);

function handleEdit() {
  if (!refill.value) return;
  modalStore.onOpen("createRefill", refill.value.id);
}

const { name } = useVehicleDisplay(() => refill.value?.vehicleId);

const isFullRefill = computed(() => refill.value?.fullRefill);
</script>

<template>
  <ResponsiveDetails
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Fuel refill"
    icon="refill"
    icon-type="refill"
    content-class="max-w-lg"
    :vehicleId="refill?.vehicleId"
    :date="refill?.date"
  >
    <template #header>
      <div>
        <span class="mono-label uppercase text-brand"> Refill · {{ name }}</span>
        <div>
          <span v-if="refill" class="text-lg font-semibold">{{ formatDate(refill?.date) }}</span>
          <span v-if="refill" class="mono-label text-xs ml-2">{{ formatTime(refill?.date) }}</span>
        </div>
      </div>
    </template>

    <template #actions>
      <UBadge
        size="sm"
        class="px-2.5 py-1.5"
        :label="isFullRefill ? 'Full refill' : 'Partial refill'"
        :variant="isFullRefill ? 'solid' : 'subtle'"
        :color="isFullRefill ? 'primary' : 'info'"
      />
    </template>

    <!-- Loading -->
    <template #body>
      <RefillDetailsHero :refill="refill" :isLoading="isLoading" />
      <RefillDetailsSection v-if="refill" :refill="refill" />

      <!-- Logged by -->
    </template>
  </ResponsiveDetails>
</template>
