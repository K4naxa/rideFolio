<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";

import { useModalStore } from "@/stores/modal.ts";
import { type TRefillForClient } from "@repo/validation";

import { computed, ref, useTemplateRef, watch } from "vue";

import RefillModalSuccess from "@/features/refill/dialogs/components/RefillModalSuccess.vue";
import { useRefillByIdQuery } from "@/features/refill/queries/refill-queries.ts";
import AnimatedSize from "@/components/ui/AnimatedSize.vue";

import RefillForm from "@/features/refill/dialogs/components/RefillForm.vue";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";
import Icon from "@/components/icons/Icon.vue";

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createRefill");
const handleClose = () => modalStore.onClose();

const isEditing = computed(() => !!modalStore.itemId);

const isDeleteModalOpen = ref(false);

// we fetch the refill data if id is provided
const { data: editableRefill } = useRefillByIdQuery(
  computed(() => (isModalOpen.value ? modalStore.itemId : undefined)),
);

const refillFormRef = useTemplateRef("refillFormRef");

const successData = ref<TRefillForClient | null>(null);
function handleFormSuccess(data: TRefillForClient) {
  successData.value = data;
}

const dialogTitle = computed(() => {
  if (successData.value) {
    return isEditing.value ? "Refill updated" : "Refill logged";
  }
  return isEditing.value ? "Edit refill" : "New Refill";
});

watch(isModalOpen, (isOpen) => {
  if (isOpen) {
    successData.value = null;
  }
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    :title="dialogTitle"
    icon="refill"
    iconType="refill"
    content-class="max-w-xl"
    key="CreateRefillModal"
  >
    <template #actions>
      <UButton variant="ghost" v-if="isEditing" square color="error" @click="isDeleteModalOpen = true">
        <Icon name="trash" class="size-4" />
      </UButton>
    </template>

    <AnimatedSize>
      <Transition name="fade">
        <!-- ============== SUCCESS / CONFIRMATION VIEW ============== -->
        <RefillModalSuccess :isEditing :refill="successData" v-if="successData" />

        <!-- ============== FORM VIEW ============== -->
        <RefillForm
          v-else
          ref="refillFormRef"
          :key="modalStore.itemId ?? 'new'"
          :initial-refill="editableRefill"
          :mode="isEditing ? 'edit' : 'create'"
          @success="handleFormSuccess"
        />
      </Transition>
    </AnimatedSize>

    <template #footer>
      <!--      Details view -->
      <UButton
        color="neutral"
        size="lg"
        v-if="successData"
        type="button"
        variant="outline"
        @click="handleClose"
        data-cy="close-refill-success-btn"
      >
        Close
      </UButton>

      <template v-else>
        <UButton
          type="button"
          size="lg"
          @click="handleClose()"
          v-if="isEditing"
          label="Cancel"
          color="neutral"
          variant="outline"
        />
        <UButton
          type="button"
          size="lg"
          @click="refillFormRef?.submit()"
          loadingAuto
          data-cy="submit-refill-btn"
          :label="editableRefill ? 'Update refill' : 'Create refill'"
        />
      </template>
    </template>
  </ResponsiveFormDialog>
  <RefillDeleteDialog
    v-if="editableRefill && isEditing"
    v-model:open="isDeleteModalOpen"
    :refill="editableRefill"
    @deleted="handleClose"
  />
</template>
