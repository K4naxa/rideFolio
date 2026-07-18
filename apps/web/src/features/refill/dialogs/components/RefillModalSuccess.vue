<script setup lang="ts">
import type { TRefillForClient } from "@repo/validation";
import Icon from "@/components/icons/Icon.vue";
import { computed } from "vue";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useModalStore } from "@/stores/modal.ts";

const props = defineProps<{
  isEditing: boolean;
  refill: TRefillForClient;
}>();

const { currencySymbol } = useCurrentUser();

const hasConsumption = computed(() => !!props.refill.consumption?.value);
const modalStore = useModalStore();
</script>

<template>
  <section class="refill-success gaps-md flex flex-col" data-cy="refill-success-view">
    <!-- Confirmation marker -->
    <div class="flex items-center gap-2.5">
      <span
        class="bg-refill/10 text-refill ring-refill/12 inline-flex size-7 items-center justify-center rounded-full ring-1"
      >
        <Icon name="check" class="size-4" />
      </span>
      <span class="text-toned text-sm font-medium tracking-tight">
        {{ isEditing ? "Updated" : "Logged" }} successfully</span
      >
    </div>

    <!-- Hero: Consumption (when present) -->
    <div v-if="hasConsumption" class="success-hero border-refill/30 bg-refill/5">
      <span
        class="text-refill/80 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase"
      >
        <Icon name="droplets" class="size-3.5" />
        Average consumption
      </span>
      <div class="text-refill mt-1.5 flex items-baseline gap-1.5 leading-none tracking-tight">
        <span class="text-3xl font-semibold tabular-nums sm:text-4xl">
          {{ props.refill.consumption?.value }}
        </span>
        <span class="text-refill/70 text-sm font-medium">{{ props.refill.consumption?.unit }}</span>
      </div>
      <span
        aria-hidden="true"
        class="bg-refill/8 pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full blur-2xl"
      />
    </div>

    <!-- Contextual line when no consumption -->

    <!--    Missed Refill-->
    <div v-else-if="props.refill.skippedRefill" class="success-hero border-warning/30 bg-warning/5 leading-tight">
      <h3 class="text-warning">Previous refill was missed</h3>
      <span class="text-muted text-sm"> Consumption resumes tracking after your next full refill. </span>
    </div>

    <!--    Partial Fill-->
    <div v-else-if="!props.refill.fullRefill" class="success-hero bg-elevated/60 leading-tight">
      <h3 class="text-base">Partial fill</h3>
      <span class="text-muted text-sm">
        Consumption is only calculated between full refills. Consumption cannot be calculated for this entry.
      </span>
    </div>

    <!--    Other? = New baseline -->
    <div v-else class="success-hero border-success/30 bg-success/5 leading-tight">
      <h3 class="text-success/80">Your new baseline</h3>
      <span class="text-muted text-sm">
        This is your new baseline. Your consumption figure lands here after your next full refill.
      </span>
    </div>

    <!-- Stat list -->
    <dl class="rise rise-2 divide-border divide-y">
      <div class="flex items-center justify-between py-3">
        <dt class="text-muted-foreground text-sm font-medium">Volume</dt>
        <dd class="text-foreground text-base font-bold tracking-tight tabular-nums">
          {{ props.refill.fuelVolume.value }} {{ props.refill.fuelVolume.unit }}
        </dd>
      </div>

      <div v-if="props.refill.costTotal != null" class="flex items-center justify-between py-3">
        <dt class="text-muted-foreground text-sm font-medium">Total cost</dt>
        <dd class="text-foreground text-base font-bold tracking-tight tabular-nums">
          {{ props.refill.costTotal.toFixed(2) }} {{ currencySymbol }}
          <span v-if="props.refill.pricePerUnit != null" class="text-muted-foreground ml-1.5 text-sm font-medium">
            {{ props.refill.pricePerUnit.toFixed(3) }} {{ currencySymbol }}/{{ props.refill.fuelVolume.unit }}
          </span>
        </dd>
      </div>

      <div class="flex items-center justify-between py-3">
        <dt class="text-muted-foreground text-sm font-medium">Odometer</dt>
        <dd class="text-foreground text-base font-bold tracking-tight tabular-nums">
          {{ props.refill.odometer.value?.toLocaleString() ?? "N/A" }} {{ props.refill.odometer.unit }}
        </dd>
      </div>
    </dl>

    <!-- Actions -->
    <div class="flex justify-end gap-2">
      <UButton
        variant="subtle"
        color="primary"
        size="lg"
        class="w-full justify-center"
        label="Done"
        @click="modalStore.onClose()"
      />
    </div>
  </section>
</template>

<style scoped>
@reference "../../../../assets/main.css";
.success-hero {
  @apply relative overflow-hidden rounded-lg border p-3;
}
</style>
