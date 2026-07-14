<script setup lang="ts">
import { useRefillDelete } from "@/features/refill/queries/refill-mutations.ts";
import { formatDateTime } from "@/lib/utils.ts";
import type { TRefillForClient } from "@repo/validation";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useVehicleInfoById } from "@/lib/composables/useVehicles.ts";
import { useToast } from "@nuxt/ui/composables";

const props = defineProps<{
  refill: TRefillForClient;
}>();

const emit = defineEmits<{
  (e: "deleted"): void;
}>();

const isOpen = defineModel<boolean>("open", { required: true });

const { mutateAsync: deleteRefill } = useRefillDelete();
const { preferredVolumeUnit } = useCurrentUser();
const { odometerUnit } = useVehicleInfoById(props.refill.vehicleId);

async function handleConfirmDelete() {
  try {
    await deleteRefill(props.refill);
    isOpen.value = false;
    emit("deleted");
  } catch (error) {
    console.error("Error deleting refill:", error);
    useToast().add({ color: "error", title: "Error", description: "Failed to delete refill." });
  }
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
    <div class="flex flex-col gap-4">
      <p class="text-foreground text-sm sm:text-base">Are you sure you want to delete this refill?</p>

      <!-- Contextual data block so the user knows exactly what they are deleting -->
      <div
        v-if="props.refill"
        class="bg-muted/50 text-muted-foreground border-border flex flex-col gap-1.5 rounded-lg border p-3 text-sm"
      >
        <div v-if="props.refill.date">
          <span class="font-medium">Date:</span> {{ formatDateTime(props.refill.date) }}
        </div>
        <div v-if="props.refill.fuelVolume?.value">
          <span class="font-medium">Amount:</span> {{ props.refill.fuelVolume.value }} {{ preferredVolumeUnit }}
        </div>
        <div v-if="props.refill.odometer?.value">
          <span class="font-medium">Odometer:</span> {{ props.refill.odometer.value.toLocaleString() }}
          {{ odometerUnit }}
        </div>
      </div>

      <p class="text-muted-foreground text-sm">
        This will permanently remove the record and recalculate your vehicle's consumption statistics. This action
        cannot be undone.
      </p>
    </div>
  </AlertDialog>
</template>
