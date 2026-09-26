<!--
  QuickLinkFormView.vue — the quick-link form as a route.

  Replaces QuickLinkModal. The reset watcher it used to carry is gone: a route
  mounts per navigation, so the form is blank because it is new, not because
  something emptied it on the way in.
-->
<script setup lang="ts">
import { reactive, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { quicklinkSchema, type QuicklinkInput } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useQuicklinkCreate } from "@/lib/queries/quicklinks/quicklink-mutation";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";

const router = useRouter();
const { goBack } = useResponsiveFormNavigation(router);

const { mutateAsync: createQuicklink } = useQuicklinkCreate();
const toast = useToast();

const formRef = useTemplateRef("form");
const formState = reactive<QuicklinkInput>({
  name: "",
  url: "",
  description: "",
});

async function onSubmit(values: FormSubmitEvent<QuicklinkInput>) {
  await createQuicklink(values.data, {
    onSuccess: () => {
      goBack();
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
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    title="Add Quick Link"
    eyebrow="Quick link"
    description="Save a URL for quick access from your dashboard."
    icon="link"
    content-class="max-w-lg"
    submit-label="Save"
    submit-data-cy="submit-btn"
    @submit="formRef?.submit()"
  >
    <UForm
      ref="form"
      :schema="quicklinkSchema"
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
        <UInput
          v-model="formState.description"
          placeholder="Short description (optional)"
          class="w-full"
        />
      </UFormField>
    </UForm>

    <template #footer>
      <UButton
        size="lg"
        @click="formRef?.submit()"
        data-cy="submit-btn"
        loadingAuto
        label="Create link"
      />
    </template>
  </ResponsiveFormDialog>
</template>
