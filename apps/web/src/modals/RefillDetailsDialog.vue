<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useRefillByIdQuery } from "@/lib/queries/refills/refill-queries.ts";
import { computed } from "vue";
import ResponsiveModal from "@/components/ResponsiveModal.vue";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "refillDetails");
const refillId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "refillDetails") modalStore.onClose();
}

const { data: refill, isLoading } = useRefillByIdQuery(refillId);

const { currencySymbol } = useCurrentUser();

function handleEdit() {
  if (!refill.value) return;
  modalStore.onOpen("createRefill", refill.value.id);
}
</script>

<template>
  <ResponsiveModal
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Fuel refill"
    icon="refill"
    icon-type="refill"
    content-class="max-w-xl"
    :vehicleId="refill?.vehicleId"
    :date="refill?.date"
  >
    <template #actions>
      <Button variant="ghost" size="icon-sm" @click="handleEdit">
        <Icon name="edit" />
      </Button>
    </template>

    <!-- Loading -->
    <template #body>
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
        <span class="text-muted-foreground text-sm">Loading details...</span>
      </div>

      <template v-else-if="refill">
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
          <div class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5">
            <span
              class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
            >
              <Icon name="odoDistance" size="sm" />
              Odometer
            </span>
            <span class="text-foreground inline-flex items-baseline gap-1 text-base font-semibold tracking-tight">
              {{ refill.odometer.value?.toLocaleString() ?? "N/A" }}
              <span class="text-muted-foreground text-xs font-medium">{{ refill.odometer.unit }}</span>
            </span>
          </div>

          <div
            v-if="refill.pricePerUnit != null"
            class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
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
    </template>
  </ResponsiveModal>
</template>
