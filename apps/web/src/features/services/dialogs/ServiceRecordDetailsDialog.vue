<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { computed, ref } from "vue";
import { formatMeasurement } from "@/lib/utils.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import AppDetailRow from "@/components/app/AppDetailRow.vue";
import AppSectionHeader from "@/components/app/AppSectionHeader.vue";
import { formatDate, formatDateMonth, formatTime } from "@/lib/utils/date";
import { useRouter } from "vue-router";
import ServiceRecordDeleteDialog from "./components/ServiceRecordDeleteDialog.vue";
import ServiceRecordDetailsItem from "./components/ServiceRecordDetailsItem.vue";
import { useServiceRecord } from "@/lib/queries/services/service-queries.ts";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "serviceDetails");
const serviceRecordId = computed(() => (isOpen.value ? modalStore.itemId : undefined));
function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "serviceDetails") modalStore.onClose();
}

const { data: serviceRecord, isLoading } = useServiceRecord(serviceRecordId);

const { currencySymbol } = useUserPreferences();
const { name: vehicleName } = useVehicleDisplay(() => serviceRecord.value?.vehicleId);

const isDeleteDialogOpen = ref(false);

const router = useRouter();
function handleEdit() {
  if (!serviceRecord.value) return;
  // Close the details sheet first — the edit form is a route now, and leaving
  // this one open would stack a dialog behind it.
  modalStore.onClose();
  void router.push({ name: "RefillEdit", params: { id: serviceRecord.value.id } });
}
</script>

<template>
  <ResponsiveDetails
    class="max-w-xl"
    desktop-content-class="max-w-2xl"
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Service record"
  >
    <template #header>
      <div>
        <span class="mono-label uppercase text-primary"> Service · {{ vehicleName }}</span>
        <h2 v-if="serviceRecord" class="text-default text-lg font-medium">{{ serviceRecord.title }}</h2>
      </div>
    </template>

    <template #body>
      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
        <span class="text-muted text-sm">Loading details...</span>
      </div>

      <div v-else-if="serviceRecord" class="flex flex-col gap-5">
        <div>
          <AppDetailRow label="Date" :divider="false" mono :value="formatDate(serviceRecord.date)" />
          <AppDetailRow label="Odometer" mono :value="formatMeasurement(serviceRecord.odometerData)" />
          <AppDetailRow
            label="Cost"
            mono
            :value="serviceRecord.costTotal ? `${serviceRecord.costTotal.toFixed(2)} ${currencySymbol}` : null"
          />
          <AppDetailRow label="Service provider" mono :value="serviceRecord.serviceProvider" />
          <AppDetailRow orientation="vertical" label="Notes" :value="serviceRecord.notes" />
        </div>

        <!-- Parts -->
        <section v-if="serviceRecord.items.length > 0" class="flex flex-col gap-2">
          <AppSectionHeader :title="`Parts · ${serviceRecord.items.length}`" />

          <div class="rounded border">
            <ServiceRecordDetailsItem v-for="item in serviceRecord.items" :key="item.rawPartName" :item="item" />
          </div>
        </section>
      </div>
    </template>

    <template #footer>
      <p class="mono-label" v-if="serviceRecord">
        logged {{ formatDateMonth(serviceRecord.createdAt) }} {{ formatTime(serviceRecord.createdAt) }}

        <template v-if="serviceRecord.creator?.name">by {{ serviceRecord.creator.name }}</template>
      </p>

      <div class="flex gap-2 lg:ml-auto mt-2 lg:mt-0">
        <UButton
          variant="outline"
          color="error"
          label="Delete"
          class="ml-auto rounded-sm"
          :disabled="!serviceRecord"
          @click="isDeleteDialogOpen = true"
        />

        <UButton
          color="neutral"
          variant="solid"
          label="Edit service"
          class="flex-1 lg:flex-none justify-center rounded-sm"
          size="lg"
          disabled
          @click="handleEdit"
        />
      </div>
    </template>
  </ResponsiveDetails>

  <ServiceRecordDeleteDialog
    v-if="isDeleteDialogOpen && serviceRecord"
    v-model:open="isDeleteDialogOpen"
    :service-record="serviceRecord"
    @deleted="modalStore.onClose()"
  />
</template>
