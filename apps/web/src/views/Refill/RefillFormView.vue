<script setup lang="ts">
import RefillForm from "@/features/refill/dialogs/components/RefillForm.vue";
import Icon from "@/components/icons/Icon.vue";
import type { Refill } from "@repo/validation";
import { computed, ref, useTemplateRef } from "vue";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { useRoute, useRouter } from "vue-router";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";
import RefillModalSuccess from "@/features/refill/dialogs/components/RefillModalSuccess.vue";
import { useRefill } from "@/features/refill/queries/refill-queries.ts";

const router = useRouter();
const route = useRoute();

// The ID of the refill to edit passed via url props.
const props = defineProps<{ id?: string }>();
const { data: editableRefill } = useRefill(computed(() => (props.id ? props.id : undefined)));

const vehicleId = (window.history.state?.vehicleId as string | undefined) ?? undefined;

// Form navigation utility to help with handling route based forms
const { goBack } = useResponsiveFormNavigation(router);

// Ref to track whether we want to render delete modal or not
const isDeleteModalOpen = ref(false);

// SuccessData is seeded when a submit has completed successfully and switches the view to show user the refill report
const successData = ref<Refill | null>(null);
function handleFormSuccess(data: Refill) {
  successData.value = data;
}

const isEditing = computed(() => route.name === "RefillEdit");

const dialogTitle = computed(() => (route.path.includes("edit") ? "Edit refill" : "Log a refill"));

const refillFormRef = useTemplateRef("refillFormRef");
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="dialogTitle"
    eyebrow="Refill"
    content-class="max-w-xl"
    key="CreateRefillModal"
    :hide-footer="!!successData"
    :bleed="!!successData"
    :submit-label="isEditing ? 'Update' : 'Save'"
    submit-data-cy="submit-refill-btn"
    @submit="refillFormRef?.submit()"
  >
    <template #actions>
      <UButton
        variant="ghost"
        v-if="isEditing"
        square
        color="error"
        aria-label="Delete refill"
        @click="isDeleteModalOpen = true"
      >
        <Icon name="trash" class="size-4" />
      </UButton>
    </template>

    <Transition name="fade">
      <!-- ============== SUCCESS / CONFIRMATION VIEW ============== -->
      <RefillModalSuccess :isEditing :refill="successData" v-if="successData" @close="goBack" />

      <!-- ============== FORM VIEW ============== -->
      <RefillForm
        v-else
        ref="refillFormRef"
        :key="id ?? 'new'"
        :initial-refill="editableRefill"
        :vehicle-id="vehicleId"
        :mode="isEditing ? 'edit' : 'create'"
        @success="handleFormSuccess"
      />
    </Transition>

    <template #footer>
      <div class="flex lg:ml-auto gap-2">
        <UButton type="button" size="lg" @click="goBack" label="Cancel" color="info" />
        <UButton
          type="button"
          color="primary"
          variant="solid"
          class="w-full justify-center"
          @click="refillFormRef?.submit()"
          loadingAuto
          data-cy="submit-refill-btn"
          :label="editableRefill ? 'Update refill' : 'Create refill'"
        />
      </div>
    </template>
  </ResponsiveFormDialog>
  <RefillDeleteDialog
    v-if="editableRefill && isEditing"
    v-model:open="isDeleteModalOpen"
    :refill="editableRefill"
    @deleted="goBack"
  />
</template>
