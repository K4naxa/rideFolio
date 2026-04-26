<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Icon from "@/components/icons/Icon.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useMaintenanceByIdQuery } from "@/lib/queries/maintenances/maintenance-queries.ts";
import { computed } from "vue";
import { getInitials } from "@/lib/utils.ts";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "maintenanceDetails");
const maintenanceId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean) {
  if (!value && modalStore.type === "maintenanceDetails") modalStore.onClose();
}

const { data: maintenance, isLoading } = useMaintenanceByIdQuery(maintenanceId);

const { data: vehicles } = useVehiclesAll();
const vehicle = computed(
  () => vehicles.value?.find((v) => v.vehicleData.id === maintenance.value?.vehicleId)?.vehicleData,
);

const { currencySymbol } = useCurrentUser();

const dateParts = computed(() => {
  if (!maintenance.value?.date) return null;
  const d = new Date(maintenance.value.date);
  return {
    day: d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
    time: d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
  };
});

// function handleEdit() {
//   if (!maintenance.value) return;
//   modalStore.onOpen("createMaintenance", maintenance.value.id);
// }
</script>

<template>
  <ResponsiveFormDialog
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Maintenance"
    icon="maintenance"
    icon-type="maintenance"
    content-class="max-w-xl"
  >
    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
      <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
      <span class="text-muted-foreground text-sm">Loading details...</span>
    </div>

    <template v-else-if="maintenance">
      <!-- Vehicle + date -->
      <div class="flex items-center gap-3">
        <VehicleAvatar :image="vehicle?.image" :type="vehicle?.type.code" class="h-11 w-14 shrink-0 rounded-lg" />
        <div class="flex min-w-0 flex-1 flex-col">
          <span class="text-foreground truncate text-[15px] leading-tight font-semibold tracking-tight">
            {{ vehicle?.name }}
          </span>
          <span class="text-muted-foreground mt-0.5 truncate text-xs">
            {{ [vehicle?.make, vehicle?.model].filter(Boolean).join(" · ") }}
          </span>
        </div>
        <div v-if="dateParts" class="shrink-0 text-right text-xs">
          <div class="text-foreground font-medium">{{ dateParts.day }}</div>
          <div class="text-muted-foreground mt-0.5 font-mono">{{ dateParts.time }}</div>
        </div>
      </div>

      <!-- Title + provider -->
      <div class="flex flex-col gap-1.5">
        <h2 class="text-foreground text-lg font-medium">{{ maintenance.title }}</h2>
        <div v-if="maintenance.serviceProvider" class="text-toned inline-flex items-center gap-1.5 text-sm">
          <Icon name="location" size="sm" class="text-muted-foreground" />
          <span>{{ maintenance.serviceProvider }}</span>
        </div>
      </div>

      <!-- Metric tiles -->
      <div class="flex flex-wrap gap-2">
        <div class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5">
          <span
            class="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium tracking-wide uppercase"
          >
            <Icon name="odoDistance" size="sm" />
            Odometer
          </span>
          <span class="text-foreground inline-flex items-baseline gap-1 text-base font-medium tracking-tight">
            {{ maintenance.odometerData.value.toLocaleString() }}
            <span class="text-muted-foreground text-xs font-medium">{{ maintenance.odometerData.unit }}</span>
          </span>
        </div>

        <div
          v-if="maintenance.costTotal != null"
          class="border-border bg-card flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
        >
          <span
            class="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium tracking-wide uppercase"
          >
            <Icon name="billing" size="sm" />
            Total cost
          </span>
          <span class="text-foreground inline-flex items-baseline gap-1 text-base font-medium tracking-tight">
            {{ maintenance.costTotal.toFixed(2) }} {{ currencySymbol }}
          </span>
        </div>
      </div>

      <!-- Parts -->
      <section v-if="maintenance.parts.length > 0" class="flex flex-col gap-2">
        <h4 class="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Parts</h4>
        <ul class="border-border divide-border/70 flex flex-col divide-y rounded-md border">
          <li
            v-for="part in maintenance.parts"
            :key="part.groupId"
            class="flex items-center justify-between gap-3 px-3 py-2.5"
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="text-foreground truncate text-sm font-medium">
                {{ part.customName ?? part.name ?? "Unknown part" }}
              </span>
              <span v-if="part.label" class="text-muted-foreground text-xs">{{ part.label }}</span>
            </div>

            <div v-if="part.locations.length" class="ml-auto flex flex-wrap justify-end gap-1">
              <UBadge v-for="loc in part.locations" :key="loc.id" variant="soft" :label="getInitials(loc.name)" />
            </div>
            <UBadge :label="part.category.name" variant="soft" size="lg" class="shrink-0" color="neutral" />
          </li>
        </ul>
      </section>

      <!-- Notes -->
      <section v-if="maintenance.notes" class="flex flex-col gap-2">
        <h4 class="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Notes</h4>
        <p class="bg-muted text-elevated rounded-md px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line">
          {{ maintenance.notes }}
        </p>
      </section>

      <!-- Logged by -->
      <div v-if="maintenance" class="text-muted inline-flex items-center gap-2 text-sm">
        <UAvatar icon="i-lucide-user" :src="maintenance.creator?.image?.thumbnail.url" size="sm" />
        <span>
          Logged by <strong class="text-toned font-medium">{{ maintenance.creator?.name }}</strong>
        </span>
      </div>
    </template>
  </ResponsiveFormDialog>
</template>
