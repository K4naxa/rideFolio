<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Badge from "@/components/ui/badge/Badge.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useVehicleDetails } from "@/lib/queries/vehicles/vehicle-queries.ts";
import {
  FUEL_TYPES,
  type FuelTypeCode,
  getCurrencySymbol,
  getOdometerUnit,
} from "@repo/validation";
import { computed } from "vue";
import { useUser } from "@/lib/queries/user/user-queries.ts";
import { useModalStore } from "@/stores/modal.ts";
import StatCard from "@/components/ui/StatCard.vue";
import DetailRow from "@/components/ui/DetailRow.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "vehicleDetails");
const vehicleId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value) modalStore.onClose();
}

const { data: details, isLoading } = useVehicleDetails(vehicleId);

const { data: user } = useUser();

const currencySymbol = computed(() => getCurrencySymbol(user.value?.preferences.currency ?? "EUR"));

const vehicle = computed(() => details.value?.vehicle);
const odometerUnit = computed(() => getOdometerUnit(vehicle.value?.odometerData.type));

const formattedDate = computed(() => {
  if (!details.value?.createdAt) return "";
  return new Date(details.value.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
});

const totalEntries = computed(() => {
  if (!details.value) return 0;
  const c = details.value.counts;
  return c.refills + c.maintenances + c.todos + c.notes + c.shoppingItems;
});

// Lifetime stats:
const totalConsumedFuel = computed(() => {
  if (!details.value?.lifetimeStats.totalFuelConsumed.value) return "N/A";
  return `${details.value.lifetimeStats.totalFuelConsumed.value.toLocaleString(undefined, { maximumFractionDigits: 1 })} ${details.value.lifetimeStats.totalFuelConsumed.unit}`;
});

const totalCost = computed(() => {
  if (!details.value?.lifetimeStats.totalCost) return "N/A";
  return `${details.value.lifetimeStats.totalCost.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currencySymbol.value}`;
});

const totalTrackedOdometer = computed(() => {
  if (!details.value?.lifetimeStats.totalTrackedOdometer.value) return "N/A";
  return `${details.value.lifetimeStats.totalTrackedOdometer.value.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${details.value.lifetimeStats.totalTrackedOdometer.unit}`;
});

const lifeTimeConsumption = computed(() => {
  if (!details.value?.lifetimeStats.consumption.value) return "N/A";
  return `${details.value.lifetimeStats.consumption.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${details.value.lifetimeStats.consumption.unit}`;
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Vehicle Details"
    description="View your vehicle details"
    content-class="max-w-xl"
  >
    <!-- Loading state -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
      <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
      <span class="text-muted-foreground text-sm">Loading details...</span>
    </div>

    <div class="space-y-6" v-else-if="details">
      <!-- Vehicle Identity -->
      <div class="flex items-start gap-4">
        <VehicleAvatar
          :image="details.vehicle.image"
          :type="details.vehicle.type.code"
          class="h-20 w-28 shrink-0 rounded-lg"
        />
        <div class="flex min-w-0 flex-col gap-1.5">
          <h3 class="truncate text-lg leading-tight font-medium">{{ vehicle?.name }}</h3>
          <div class="flex flex-wrap items-center gap-1.5">
            <Badge
              v-if="vehicle?.make"
              class="bg-muted text-foreground rounded-md text-xs font-normal"
            >
              {{ vehicle.make }}
            </Badge>
            <Badge
              v-if="vehicle?.model"
              class="bg-muted text-foreground rounded-md text-xs font-normal"
            >
              {{ vehicle.model }}
            </Badge>
            <Badge
              v-if="vehicle?.year"
              class="bg-muted text-foreground rounded-md text-xs font-normal"
            >
              {{ vehicle.year }}
            </Badge>
          </div>
          <span class="text-muted-foreground text-xs">
            Owned by {{ details.vehicle.owner.name }}
          </span>
        </div>
      </div>

      <!-- Vehicle Information -->
      <section class="flex flex-col gap-2">
        <SectionHeader>Information</SectionHeader>
        <div class="grid grid-cols-2 gap-x-6 gap-y-2.5">
          <DetailRow label="Type" :value="details.vehicle.type.code" />
          <DetailRow
            label="Fuel type"
            :value="FUEL_TYPES[details.vehicle.fuelType as FuelTypeCode]?.label ?? ''"
          />
          <DetailRow
            v-if="details.vehicle.licensePlate"
            label="License plate"
            :value="details.vehicle.licensePlate"
          />
          <DetailRow v-if="details.vehicle.vin" label="VIN" :value="details.vehicle.vin" />
          <DetailRow label="Odometer type" :value="details.vehicle.odometerData.type ?? ''" />
          <DetailRow
            label="Current reading"
            :value="
              details.vehicle.odometerData.value != null
                ? `${details.vehicle.odometerData.value.toLocaleString()} ${odometerUnit}`
                : 'Not set'
            "
          />
          <DetailRow label="Added" :value="formattedDate" />
        </div>
      </section>

      <!-- Lifetime Stats -->
      <section class="flex flex-col gap-2">
        <SectionHeader>Lifetime Stats</SectionHeader>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard icon="refill" :value="details.counts.refills" label="Refills" />
          <StatCard icon="maintenance" :value="details.counts.maintenances" label="Maintenances" />
          <StatCard icon="todo" :value="details.counts.todos" label="To-dos" />
          <StatCard icon="notes" :value="details.counts.notes" label="Notes" />
          <StatCard
            icon="shoppingCart"
            :value="details.counts.shoppingItems"
            label="Shopping items"
          />
          <StatCard icon="stats" :value="totalEntries" label="Total entries" />
        </div>
      </section>

      <!-- Fuel & Cost Summary -->
      <section class="flex flex-col gap-2">
        <SectionHeader>Consumption & Cost</SectionHeader>
        <div class="grid grid-cols-2 gap-x-6 gap-y-2.5">
          <DetailRow label="Total consumed fuel" :value="totalConsumedFuel" />
          <DetailRow label="Total cost" :value="totalCost" />
          <DetailRow label="Tracked for" :value="totalTrackedOdometer" />
          <DetailRow label="average consumption" :value="lifeTimeConsumption" />
        </div>
      </section>
    </div>
  </ResponsiveFormDialog>
</template>
