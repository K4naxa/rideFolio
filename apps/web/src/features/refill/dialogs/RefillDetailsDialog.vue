<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { useRouter } from "vue-router";
import { useRefill } from "@/features/refill/queries/refill-queries.ts";
import { computed, ref } from "vue";
import RefillDetailsSection from "@/features/refill/dialogs/components/RefillDetailsSection.vue";
import RefillDetailsHero from "@/features/refill/dialogs/components/RefillDetailsHero.vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay.ts";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";
import { AppIcons } from "@/assets/AppIcons";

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

const { name: vehicleName } = useVehicleDisplay(() => refill.value?.vehicleId);
</script>

<template>
  <ResponsiveDetails
    :open="isOpen"
    @update:open="handleOpenChange"
    desktop-content-class="max-w-xl"
    title="Fuel refill"
  >
    <template #header>
      <div class="flex min-w-0 items-center gap-2.5">
        <UBadge size="lg" label="Refill" class="bg-refill/10 text-refill">
          <template #leading>
            <Icon name="refill" class="size-4" />
          </template>
          Refill
        </UBadge>

        <span class="truncate text-sm">{{ vehicleName }}</span>
      </div>
    </template>
    <template #actions>
      <UButton
        variant="ghost"
        color="neutral"
        size="sm"
        :icon="AppIcons.edit"
        :disabled="!refill"
        class="text-muted"
        name="Edit refill"
        aria-label="Edit refill"
        square
        @click="handleEdit"
      />
      <UButton
        variant="ghost"
        color="error"
        size="sm"
        :icon="AppIcons.trash"
        :disabled="!refill"
        class="text-muted"
        square
        @click="isDeleteDialogOpen = true"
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
      <p class="mono-label" v-if="refill?.creator?.name">logged by {{ refill.creator.name }}</p>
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
