<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { computed, ref } from "vue";
import { formatMeasurement } from "@/lib/utils.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import AppDetailRow from "@/components/app/AppDetailRow.vue";
import { formatDate } from "@/lib/utils/date";
import { useRouter } from "vue-router";
import ServiceRecordDeleteDialog from "./components/ServiceRecordDeleteDialog.vue";
import ServiceRecordDetailsItem from "./components/ServiceRecordDetailsItem.vue";
import { useServiceRecord } from "@/lib/queries/services/service-queries.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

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
  modalStore.onClose();
  void router.push({ name: "ServiceEdit", params: { id: serviceRecord.value.id } });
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
        <div class="flex min-w-0 items-center gap-2.5">
          <UBadge size="lg" label="Service" class="bg-service/10 text-service">
            <template #leading>
              <Icon name="service" class="size-4" />
            </template>
          </UBadge>

          <span class="truncate text-sm">{{ vehicleName }}</span>
        </div>
      </div>
    </template>

    <template #actions>
      <UButton
        variant="ghost"
        color="neutral"
        size="sm"
        :icon="AppIcons.edit"
        :disabled="!serviceRecord"
        class="text-muted"
        name="Edit service record"
        aria-label="Edit service record"
        @click="handleEdit"
      />

      <UButton
        variant="ghost"
        color="error"
        size="sm"
        :icon="AppIcons.trash"
        :disabled="!serviceRecord"
        class="text-muted"
        name="Delete service record"
        aria-label="Delete service record"
        @click="isDeleteDialogOpen = true"
      />
    </template>
    <template #body>
      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
        <span class="text-muted text-sm">Loading details...</span>
      </div>

      <div v-else-if="serviceRecord" class="flex flex-col gap-5">
        <div>
          <h2 v-if="serviceRecord" class="text-default text-lg font-medium">{{ serviceRecord.title }}</h2>
          <p v-if="serviceRecord" class="text-toned text-sm">{{ serviceRecord.notes }}</p>
          <AppDetailRow label="Date" :divider="false" mono :value="formatDate(serviceRecord.date)" />
          <AppDetailRow label="Odometer" mono :value="formatMeasurement(serviceRecord.odometerData)" />
          <AppDetailRow
            label="Cost"
            mono
            :value="serviceRecord.costTotal ? `${serviceRecord.costTotal.toFixed(2)} ${currencySymbol}` : null"
          />
          <AppDetailRow label="Service provider" mono :value="serviceRecord.serviceProvider" />
        </div>

        <!-- Parts -->
        <section v-if="serviceRecord.items.length > 0" class="flex flex-col gap-2">
          <span class="w-full mono-label items-end flex justify-between">
            <span>Parts</span>
            <UBadge :label="serviceRecord.items.length" class="ml-auto"></UBadge>
          </span>

          <div class="rounded border">
            <ServiceRecordDetailsItem v-for="item in serviceRecord.items" :key="item.rawPartName" :item="item" />
          </div>
        </section>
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
