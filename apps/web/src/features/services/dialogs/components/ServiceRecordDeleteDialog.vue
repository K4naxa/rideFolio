<script setup lang="ts">
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useServiceRecordDelete } from "@/lib/queries/services/service-mutations";
import { formatMeasurement } from "@/lib/utils.ts";
import { formatDateTime } from "@/lib/utils/date.ts";
import type { ServiceRecordView } from "@repo/validation";

const props = defineProps<{
  serviceRecord: ServiceRecordView;
}>();

const emit = defineEmits<{
  (e: "deleted"): void;
}>();

const isOpen = defineModel<boolean>("open", { required: true });

const { mutateAsync: deleteServiceRecord } = useServiceRecordDelete();
const { currencySymbol } = useUserPreferences();

async function handleConfirmDelete() {
  await deleteServiceRecord({
    serviceRecordId: props.serviceRecord.id,
    vehicleId: props.serviceRecord.vehicleId,
  });
  isOpen.value = false;
  emit("deleted");
}
</script>

<template>
  <AlertDialog
    v-model:open="isOpen"
    :onConfirm="handleConfirmDelete"
    title="Delete service record"
    confirmText="Delete service"
    confirmColor="error"
  >
    <div class="flex flex-col gap-4" data-testid="service-delete-dialog">
      <p class="text-sm text-default sm:text-base">Are you sure you want to delete this service record?</p>

      <!-- Contextual data block so the user knows exactly what they are deleting -->
      <div class="flex flex-col gap-1.5 rounded-lg border border-default bg-muted p-3 text-sm text-muted">
        <div><span class="font-medium">Title:</span> {{ props.serviceRecord.title }}</div>
        <div v-if="props.serviceRecord.date">
          <span class="font-medium">Date:</span> {{ formatDateTime(props.serviceRecord.date) }}
        </div>
        <div v-if="props.serviceRecord.costTotal != null">
          <span class="font-medium">Cost:</span> {{ props.serviceRecord.costTotal.toFixed(2) }}
          {{ currencySymbol }}
        </div>
        <div v-if="props.serviceRecord.odometerData.value != null">
          <span class="font-medium">Odometer:</span>
          {{ formatMeasurement(props.serviceRecord.odometerData) }}
        </div>
      </div>

      <p class="text-sm text-muted">
        This will permanently remove the record and everything logged under it. This action cannot be undone.
      </p>
    </div>
  </AlertDialog>
</template>
