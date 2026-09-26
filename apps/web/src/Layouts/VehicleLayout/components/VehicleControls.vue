<script setup lang="ts">
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import { useModalStore } from "@/stores/modal.ts";
import { ref } from "vue";
import { useVehicleDelete } from "@/lib/queries/vehicles/vehicle-mutations.ts";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useRouter } from "vue-router";
import AlertDialog from "@/components/AlertDialog.vue";
import type { HTMLAttributes } from "vue";
import { AppIcons } from "@/assets/AppIcons";

/**
 * `triggerClass` exists for VehicleHero, which renders this menu over the
 * hero photograph and needs the canvas's glass treatment on the trigger.
 * Callers that omit it keep the default ghost button.
 */
const props = defineProps<{ triggerClass?: HTMLAttributes["class"] }>();

const modalStore = useModalStore();
const router = useRouter();

const { mutateAsync: deleteVehicle } = useVehicleDelete();
const { currentVehicle, currentVehicleId, isOwner } = useCurrentVehicle();

function handleDeleteClick() {
  isDeleteModalOpen.value = true;
}

const isDeleteModalOpen = ref(false);

async function handleConfirmDelete() {
  if (!currentVehicleId.value) return;
  await deleteVehicle(currentVehicleId.value);
  await router.push("/dashboard");
}
</script>

<template>
  <ResponsiveDropdown
    testId="vehicle-controls"
    :triggerClass="props.triggerClass"
    :items="[
      {
        label: 'Details',
        action: () => modalStore.onOpen('vehicleDetails', currentVehicleId),
        icon: AppIcons.fileText,
      },
      {
        label: 'Edit',
        action: () => router.push({ name: 'VehicleEdit', params: { id: currentVehicleId } }),
        icon: AppIcons.edit,
        disabled: !isOwner,
      },
      {
        label: 'Delete',
        action: handleDeleteClick,
        icon: AppIcons.trash,
        color: 'error',
        disabled: !isOwner,
      },
    ]"
  >
    <template #header>
      <VehicleItem :vehicle="currentVehicle" />
    </template>
  </ResponsiveDropdown>

  <AlertDialog
    v-model:open="isDeleteModalOpen"
    :onConfirm="handleConfirmDelete"
    title="Delete Vehicle"
    confirmText="Delete"
    confirmColor="error"
  >
    <p v-if="currentVehicle?.name">
      Are you sure you want to delete <strong> {{ currentVehicle.name }} </strong>?
      <br />
      This action cannot be undone.
    </p>
    <p v-else>Are you sure you want to delete this vehicle? This action cannot be undone.</p>
  </AlertDialog>
</template>

<style scoped></style>
