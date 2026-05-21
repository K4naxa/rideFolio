<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import { useQuicklinkCreate } from "@/lib/queries/quicklinks/quicklink-mutation";
import { useModalStore } from "@/stores/modal";
import { QuicklinkSchema, type QuicklinkSchemaType } from "@repo/validation";
import { computed, reactive, useTemplateRef, watch } from "vue";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "quicklink");
const handleClose = () => modalStore.onClose();

const { mutateAsync: createQuicklink } = useQuicklinkCreate();
const toast = useToast();

const formRef = useTemplateRef("form");
const formState = reactive<QuicklinkSchemaType>({
  name: "",
  url: "",
  description: "",
});

async function onSubmit(values: FormSubmitEvent<QuicklinkSchemaType>) {
  await createQuicklink(values.data, {
    onSuccess: () => {
      modalStore.onClose();
    },
    onError: (error) => {
      toast.add({
        title: "Error creating quicklink",
        color: "error",
        icon: AppIcons.error,
      });
      console.error(error);
    },
  });
}

watch(isModalOpen, () => {
  Object.assign(formState, {
    name: "",
    url: "",
    description: "",
  });
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    title="Add Quick Link"
    description="Save a URL for quick access from your dashboard."
    icon="link"
    content-class="max-w-lg"
  >
    <UForm
      ref="form"
      :schema="QuicklinkSchema"
      :state="formState"
      @submit="onSubmit"
      class="space-y-4"
      data-cy="quicklink-form"
    >
      <UFormField name="name" label="Name">
        <UInput v-model="formState.name" placeholder="My favourite garage" class="w-full" />
      </UFormField>
      <UFormField name="url" label="URL">
        <UInput
          v-model="formState.url"
          placeholder="example.com"
          class="w-full"
          :ui="{
            base: 'pl-15',
            leading: 'pointer-events-none',
          }"
        >
          <template #leading>
            <p class="text-muted text-sm">https://</p>
          </template>
        </UInput>
      </UFormField>

      <UFormField name="description" label="Description">
        <UInput v-model="formState.description" placeholder="Short description (optional)" class="w-full" />
      </UFormField>
    </UForm>
    <template #footer>
      <UButton size="lg" @click="formRef?.submit()" data-cy="submit-btn" loadingAuto label="Create link" />
    </template>
  </ResponsiveFormDialog>
</template>
