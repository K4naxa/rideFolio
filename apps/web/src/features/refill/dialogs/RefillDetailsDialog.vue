<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { useRefill } from "@/features/refill/queries/refill-queries.ts";
import { computed, ref } from "vue";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";
import { formatDate, formatDateMonth, formatTime } from "@/lib/utils/date.ts";
import { useRefillDelete } from "@/features/refill/queries/refill-mutations.ts";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "refillDetails");
const refillId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

const isDeleteDialogOpen = ref(false);

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "refillDetails") modalStore.onClose();
}

const { data: refill } = useRefill(refillId);
const { mutateAsync: deleteRefill } = useRefillDelete();

function handleEdit() {
  if (!refill.value) return;
  modalStore.onOpen("createRefill", refill.value.id);
}

async function handleDelete() {
  if (!refill.value) return;
  await deleteRefill({ id: refill.value.id, vehicleId: refill.value.vehicleId });
  modalStore.onClose();
}

const { name } = useVehicleDisplay(() => refill.value?.vehicleId);

const isFullRefill = computed(() => refill.value?.fullRefill);
</script>

<template>
  <ResponsiveDetails
    :open="isOpen"
    @update:open="handleOpenChange"
    :vehicleId="refill?.vehicleId"
    desktop-content-class="max-w-xl"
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
        class="uppercase py-1.5 px-2 h-fit"
        size="xs"
        :label="isFullRefill ? 'Full Refill' : 'Partial refill'"
        :variant="isFullRefill ? 'solid' : 'subtle'"
        :color="isFullRefill ? 'primary' : 'info'"
      />
    </template>

    <!-- Loading -->
    <template #body>
      <RefillDetailsSection v-if="refill" :refill="refill" />

      <!-- Logged by -->
    </template>

    <template #footer>
      <p class="hidden lg:block uppercase mono-label" v-if="refill">
        logged {{ formatDateMonth(refill?.createdAt) }} {{ formatTime(refill.createdAt) }} by
        {{ refill?.creator?.name }}
      </p>
      <UButton
        variant="outline"
        color="info"
        label="Delete"
        class="ml-auto"
        @click="isDeleteDialogOpen = true"
      />

      <UButton
        variant="solid"
        color="neutral"
        label="Edit refill"
        class="uppercase mono-label text-xs"
        size="lg"
        @click="handleEdit"
      />
    </template>
  </ResponsiveDetails>

  <AlertDialog
    v-model:open="isDeleteDialogOpen"
    :onConfirm="handleDelete"
    title="Delete Refill"
    confirmText="Delete"
    confirmColor="error"
  >
    <p>Are you sure you want to delete this refill?</p>
    <p>This action cannot be undone.</p>
  </AlertDialog>
</template>
