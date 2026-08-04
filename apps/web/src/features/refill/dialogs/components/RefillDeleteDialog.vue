<script setup lang="ts">
import { useRefillDelete } from "@/features/refill/queries/refill-mutations.ts";
import { formatNumber } from "@/lib/utils.ts";
import { formatDateTime } from "@/lib/utils/date.ts";

import type { Refill } from "@repo/validation";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";

const props = defineProps<{
  refill: Refill;
}>();

const emit = defineEmits<{
  (e: "deleted"): void;
}>();

const isOpen = defineModel<boolean>("open", { required: true });

const { mutateAsync: deleteRefill } = useRefillDelete();
const { preferredVolumeUnit } = useUserPreferences();
const { odometerUnit } = useVehicleDisplay(props.refill.vehicleId);

async function handleConfirmDelete() {
  await deleteRefill(props.refill);
  isOpen.value = false;
  emit("deleted");
}
</script>

<template>
  <AlertDialog
    v-model:open="isOpen"
    :onConfirm="handleConfirmDelete"
    title="Delete Refill"
    confirmText="Delete refill"
    confirmColor="error"
  >
    <div class="flex flex-col gap-4" data-testid="refill-delete-dialog">
      <p class="text-foreground text-sm sm:text-base">
        Are you sure you want to delete this refill?
      </p>

      <!-- Contextual data block so the user knows exactly what they are deleting -->
      <div
        v-if="props.refill"
        class="bg-muted/50 text-muted-foreground border-border flex flex-col gap-1.5 rounded-lg border p-3 text-sm"
      >
        <div v-if="props.refill.date">
          <span class="font-medium">Date:</span> {{ formatDateTime(props.refill.date) }}
        </div>
        <div v-if="props.refill.fuelVolume?.value">
          <span class="font-medium">Amount:</span> {{ props.refill.fuelVolume.value }}
          {{ preferredVolumeUnit }}
        </div>
        <div v-if="props.refill.odometer?.value">
          <span class="font-medium">Odometer:</span> {{ formatNumber(props.refill.odometer.value) }}
          {{ odometerUnit }}
        </div>
      </div>

      <p class="text-muted-foreground text-sm">
        This will permanently remove the record and recalculate your vehicle's consumption
        statistics. This action cannot be undone.
      </p>
    </div>
  </AlertDialog>
</template>
