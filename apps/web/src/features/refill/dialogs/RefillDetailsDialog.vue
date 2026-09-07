<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { useRouter } from "vue-router";
import { useRefill } from "@/features/refill/queries/refill-queries.ts";
import { computed, ref } from "vue";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";
import RefillDetailsHero from "@/features/refill/dialogs/components/RefillDetailsHero.vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";
import { formatDate, formatDateMonth, formatTime } from "@/lib/utils/date.ts";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";

const modalStore = useModalStore();
const router = useRouter();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "refillDetails");
const refillId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

const isDeleteDialogOpen = ref(false);

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "refillDetails") modalStore.onClose();
}

const { data: refill } = useRefill(refillId);

function handleEdit() {
  if (!refill.value) return;
  // Close the details sheet first — the edit form is a route now, and leaving
  // this one open would stack a dialog behind it.
  modalStore.onClose();
  void router.push({ name: "RefillEdit", params: { id: refill.value.id } });
}

const { name } = useVehicleDisplay(() => refill.value?.vehicleId);

const isFullRefill = computed(() => refill.value?.fullRefill);
</script>

<template>
  <ResponsiveDetails
    :open="isOpen"
    @update:open="handleOpenChange"
    desktop-content-class="max-w-xl"
    title="Fuel refill"
  >
    <template #header>
      <div>
        <span class="mono-label uppercase text-primary"> Refill · {{ name }}</span>
        <div>
          <span v-if="refill" class="text-lg font-semibold">{{ formatDate(refill?.date) }}</span>
          <span v-if="refill" class="mono-label text-xs ml-2">{{ formatTime(refill?.date) }}</span>
        </div>
      </div>
    </template>

    <template #actions>
      <!-- Gated on `refill`: `isFullRefill` is undefined while the query is in
           flight, which would flash "Partial refill" before the real value. -->
      <UBadge
        v-if="refill"
        class="uppercase h-7 px-2.5"
        :label="isFullRefill ? 'Full Refill' : 'Partial refill'"
        :variant="isFullRefill ? 'solid' : 'subtle'"
        :color="isFullRefill ? 'primary' : 'info'"
      />
    </template>

    <template #body>
      <RefillDetailsSection v-if="refill" :refill="refill" />

      <!-- The body was previously empty until the query resolved, so opening
           the modal showed an unexplained blank panel. -->
      <div v-else class="space-y-4">
        <RefillDetailsHero is-loading />
        <div class="space-y-3 py-2">
          <USkeleton v-for="n in 3" :key="n" class="h-5 w-full" />
        </div>
      </div>
    </template>

    <template #footer>
      <p class="mono-label" v-if="refill">
        logged {{ formatDateMonth(refill.createdAt) }} {{ formatTime(refill.createdAt) }}
        <template v-if="refill.creator?.name">by {{ refill.creator.name }}</template>
      </p>
      <!-- Disabled rather than hidden while loading: both actions need `refill`
           (and RefillDeleteDialog only mounts once it exists), and a footer that
           grows buttons mid-open shifts the layout under the cursor. -->
      <div class="flex gap-2 lg:ml-auto mt-2 lg:mt-0">
        <UButton
          variant="outline"
          color="info"
          label="Delete"
          class="ml-auto rounded-sm"
          :disabled="!refill"
          @click="isDeleteDialogOpen = true"
        />

        <UButton
          color="primary"
          label="Edit refill"
          class="flex-1 lg:flex-none justify-center rounded-sm"
          size="lg"
          :disabled="!refill"
          @click="handleEdit"
        />
      </div>
    </template>
  </ResponsiveDetails>

  <!-- The feature's own delete dialog, not a bare AlertDialog: it names the
       refill being removed and warns that consumption gets recalculated. -->
  <RefillDeleteDialog
    v-if="refill"
    v-model:open="isDeleteDialogOpen"
    :refill="refill"
    @deleted="modalStore.onClose()"
  />
</template>
