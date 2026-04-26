<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useRefillByIdQuery } from "@/lib/queries/refills/refill-queries.ts";
import { computed } from "vue";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "refillDetails");
const refillId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean) {
  if (!value && modalStore.type === "refillDetails") modalStore.onClose();
}

const { data: refill, isLoading } = useRefillByIdQuery(refillId);

const { data: vehicles } = useVehiclesAll();
const vehicle = computed(() => vehicles.value?.find((v) => v.vehicleData.id === refill.value?.vehicleId)?.vehicleData);

const { currencySymbol } = useCurrentUser();

const dateParts = computed(() => {
  if (!refill.value?.date) return null;
  const d = new Date(refill.value.date);
  return {
    day: d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
    time: d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
  };
});

function handleEdit() {
  if (!refill.value) return;
  modalStore.onOpen("createRefill", refill.value.id);
}
</script>

<template>
  <ResponsiveFormDialog
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Fuel refill"
    icon="refill"
    icon-type="refill"
    content-class="max-w-xl"
  >
    <template #headerActions>
      <Button variant="ghost" size="icon-sm" @click="handleEdit">
        <Icon name="edit" />
      </Button>
    </template>

    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
      <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
      <span class="text-muted-foreground text-sm">Loading details...</span>
    </div>

    <template v-else-if="refill">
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
        <div v-if="dateParts" class="shrink-0 text-right">
          <div class="text-foreground text-[12.5px] font-medium">{{ dateParts.day }}</div>
          <div class="text-muted-foreground mt-0.5 font-mono text-[11.5px]">{{ dateParts.time }}</div>
        </div>
      </div>

      <!-- Hero figures -->
      <div class="bg-elevated/50 divide-border grid grid-cols-2 gap-3 divide-x rounded-lg p-4">
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs font-medium tracking-wider uppercase">Volume</span>
          <span
            class="text-foreground inline-flex items-baseline gap-1.5 text-xl leading-none font-medium tracking-tight"
          >
            {{ refill.fuelVolume.value }}
            <span class="text-muted-foreground text-xs font-medium">{{ refill.fuelVolume.unit }}</span>
          </span>
        </div>
        <div v-if="refill.costTotal != null" class="border-border flex flex-col gap-1 pl-4">
          <span class="text-muted-foreground text-xs font-medium tracking-wider uppercase">Total cost</span>
          <span class="text-foreground text-xl leading-none font-semibold tracking-tight">
            {{ refill.costTotal.toFixed(2) }} {{ currencySymbol }}
          </span>
        </div>
      </div>

      <!-- Metric tiles -->
      <div class="flex flex-wrap gap-2">
        <div class="border-border bg-card flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5">
          <span
            class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
          >
            <Icon name="odoDistance" size="sm" />
            Odometer
          </span>
          <span class="text-foreground inline-flex items-baseline gap-1 text-base font-semibold tracking-tight">
            {{ refill.odometer.value.toLocaleString() }}
            <span class="text-muted-foreground text-xs font-medium">{{ refill.odometer.unit }}</span>
          </span>
        </div>

        <div
          v-if="refill.pricePerUnit != null"
          class="border-border bg-card flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
        >
          <span
            class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
          >
            <Icon name="billing" size="sm" />
            Price / unit
          </span>
          <span class="text-foreground inline-flex items-baseline gap-1 text-base font-semibold tracking-tight">
            {{ refill.pricePerUnit.toFixed(3) }} {{ currencySymbol }}
            <span class="text-muted-foreground text-xs font-medium">/ {{ refill.fuelVolume.unit }}</span>
          </span>
        </div>

        <div
          v-if="refill.consumption"
          class="border-refill/30 bg-refill/5 flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
        >
          <span class="text-refill/80 inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase">
            <Icon name="consumption" size="sm" />
            Consumption
          </span>
          <span class="text-refill inline-flex items-baseline gap-1 text-base font-semibold tracking-tight">
            {{ refill.consumption.value }}
            <span class="text-refill/70 text-xs font-medium">{{ refill.consumption.unit }}</span>
          </span>
        </div>
      </div>

      <!-- Notes -->
      <section v-if="refill.notes" class="flex flex-col gap-2">
        <h4 class="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">Notes</h4>
        <p class="bg-muted text-foreground/85 rounded-md px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line">
          {{ refill.notes }}
        </p>
      </section>

      <!-- Logged by -->
      <div v-if="refill.creator" class="text-muted-foreground inline-flex items-center gap-2 text-xs">
        <span class="bg-muted text-muted-foreground inline-flex size-5 items-center justify-center rounded-full">
          <Icon name="user" size="sm" class="size-3" />
        </span>
        <span
          >Logged by <strong class="text-foreground/80 font-medium">{{ refill.creator.name }}</strong></span
        >
      </div>
    </template>
  </ResponsiveFormDialog>
</template>
