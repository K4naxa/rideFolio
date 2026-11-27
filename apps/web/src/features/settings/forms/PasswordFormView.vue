<script setup lang="ts">
import { reactive, useTemplateRef } from "vue";
import { useToast } from "@nuxt/ui/composables";
import type { FormSubmitEvent } from "@nuxt/ui";
import { userPasswordUpdateSchema, type UserPasswordUpdateInput } from "@repo/validation";
import { authClient } from "@/lib/authClient.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const section = { name: "SettingsSecurity" };

const toast = useToast();
const { back } = useOverlay();

const form = useTemplateRef("form");
const state = reactive<UserPasswordUpdateInput>({
  currentPassword: "",
  newPassword: "",
  newPasswordConfirmation: "",
  revokeOtherSessions: true,
});

async function onSubmit(event: FormSubmitEvent<UserPasswordUpdateInput>) {
  await authClient.changePassword(
    { ...event.data },
    {
      onError: (error) => {
        if (error.error?.code === "INVALID_PASSWORD") {
          form.value?.setErrors([{ name: "currentPassword", message: "Incorrect password" }]);
          return;
        }
        console.error("Error changing password:", error);
        toast.add({
          title: "Failed to change password.",
          description: "Try again later",
          color: "error",
          icon: AppIcons.error,
        });
      },
      onSuccess: () => {
        toast.add({ title: "Password updated successfully.", color: "success" });
        void back(section);
      },
    },
  );
}
</script>

<template>
  <OverlayPage title="Change password" :back-to="section">
    <UForm ref="form" :schema="userPasswordUpdateSchema" :state="state" class="flex flex-col gap-5" @submit="onSubmit">
      <UFormField name="currentPassword" label="Current password" required>
        <UInput
          v-model="state.currentPassword"
          type="password"
          autocomplete="current-password"
          placeholder="Current password"
          class="w-full"
        />
      </UFormField>
      <UFormField name="newPassword" label="New password" required>
        <UInput
          v-model="state.newPassword"
          type="password"
          autocomplete="new-password"
          placeholder="New password"
          class="w-full"
        />
      </UFormField>
      <UFormField name="newPasswordConfirmation" label="Confirm new password" required>
        <UInput
          v-model="state.newPasswordConfirmation"
          type="password"
          autocomplete="new-password"
          placeholder="Confirm new password"
          class="w-full"
        />
      </UFormField>
      <UCheckbox v-model="state.revokeOtherSessions" label="Sign out other sessions" size="lg" />
    </UForm>

    <template #footer>
      <UButton label="Update password" loading-auto class="justify-center" @click="form?.submit()" />
    </template>
  </OverlayPage>
</template>
