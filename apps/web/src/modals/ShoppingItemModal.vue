<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import { useShoppingCreate } from "@/lib/queries/shopping/shopping-mutations";
import { useModalStore } from "@/stores/modal";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { type ShoppingItemValues, ShoppingListItemSchema } from "@repo/validation";
import { computed, reactive, useTemplateRef, watch } from "vue";
import type { FormSubmitEvent } from "@nuxt/ui";

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createShoppingItem");
const handleClose = () => modalStore.onClose();

const { currentVehicleId } = useCurrentVehicle();
const { mutateAsync: createItem } = useShoppingCreate();

const formRef = useTemplateRef("form");

const initialState = (): ShoppingItemValues => ({
  vehicleId: currentVehicleId.value ?? "",
  name: "",
  price: undefined,
  isPurchased: false,
});

const formState = reactive<ShoppingItemValues>(initialState());

async function onSubmit(event: FormSubmitEvent<ShoppingItemValues>) {
  await createItem(event.data, {
    onSuccess: () => {
      handleClose();
    },
  });
}

watch(isModalOpen, (open) => {
  if (!open) return;
  Object.assign(formState, initialState());
  formRef.value?.clear();
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    title="Add Shopping Item"
    description="Add an item to your vehicle's shopping list."
    content-class="max-w-lg"
  >
    <UForm
      ref="form"
      :schema="ShoppingListItemSchema"
      :state="formState"
      @submit="onSubmit"
      class="flex flex-col gap-4"
      data-cy="shopping-item-form"
    >
      <UFormField label="Name" required name="name">
        <UInput v-model="formState.name" placeholder="Brake pads, oil filter..." autocomplete="off" class="w-full" />
      </UFormField>
      <UFormField label="Price" name="price">
        <UInput v-model="formState.price" type="number" step="0.01" placeholder="0.00" class="w-full" />
      </UFormField>
    </UForm>

    <template #footer>
      <UButton
        @click="formRef?.submit()"
        loading-auto
        data-cy="submit-btn"
        label="Add item"
        class="ml-auto w-full justify-center sm:w-auto"
      />
    </template>
  </ResponsiveFormDialog>
</template>
