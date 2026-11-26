<script setup lang="ts">
import ResponsiveDialog from "@/components/ResponsiveDialog.vue";
import Label from "../../../../components/ui/label/Label.vue";
import { authClient } from "@/lib/authClient.ts";
import { useUser } from "@/lib/queries/user/user-queries";
import { userPasswordUpdateSchema, type UserPasswordUpdateInput } from "@repo/validation";
import { reactive, ref, unref, useTemplateRef } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import z from "zod";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import type { FormSubmitEvent } from "@nuxt/ui";

const { data: user } = useUser();
const toast = useToast();
const redirectUrl = import.meta.env.VITE_FRONTEND_URL + "/dashboard";

const showPasswordChangeDialog = ref(false);
const passwordFormRef = useTemplateRef("passwordForm");

const showEmailChangeDialog = ref(false);
const emailFormRef = useTemplateRef("emailForm");
const emailFormState = reactive<EmailUpdateValues>({ newEmail: "" });
const userEmailSchema = z.object({ newEmail: z.email("Invalid email address") }).refine(
  (data) => {
    const currentEmail = unref(user)?.email?.trim().toLowerCase();
    if (!currentEmail) return true;
    return data.newEmail.trim().toLowerCase() !== currentEmail;
  },
  {
    path: ["newEmail"],
    message: "New email must be different from your current email",
  },
);

type EmailUpdateValues = z.infer<typeof userEmailSchema>;

const passwordState = reactive<UserPasswordUpdateInput>({
  currentPassword: "",
  newPassword: "",
  newPasswordConfirmation: "",
  revokeOtherSessions: true,
});

async function onPasswordSubmit(event: FormSubmitEvent<UserPasswordUpdateInput>) {
  await authClient.changePassword(
    { ...event.data },
    {
      onError: (error) => {
        if (error && error.error?.code === "INVALID_PASSWORD") {
          // passwordFormRef.value?.setErrors({ name: "currentPassword", message: "Incorrect password" });
        } else {
          console.error("Error changing password:", error);
          toast.add({
            title: "Failed to change password. ",
            description: "Try again later",
            color: "error",
            icon: AppIcons.error,
          });
        }
      },
      onSuccess: () => {
        toast.add({
          title: "Password updated successfully.",
          color: "success",
        });
        showPasswordChangeDialog.value = false;
      },
    },
  );
}
async function onEmailSubmit(event: FormSubmitEvent<EmailUpdateValues>) {
  console.log("onEmailSubmit", event.data);
  await authClient.changeEmail(
    { newEmail: event.data.newEmail, callbackURL: redirectUrl },

    {
      onError: (error) => {
        console.error("Error changing email:", error);
        toast.add({
          title: "Failed to change email. ",
          description: "Please try again later",
          color: "error",
          icon: AppIcons.error,
        });
      },
      onSuccess: () => {
        toast.add({
          title: "Request to change email sent.",
          description: "Confirmation email sent to your new address.",
          color: "success",
        });
        showEmailChangeDialog.value = false;
      },
    },
  );
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <SectionHeader>Email & password</SectionHeader>

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Email</Label>
        <span class="text-muted text-sm">
          {{ user?.email }}
        </span>
      </div>
      <UButton
        color="neutral"
        variant="outline"
        @click="showEmailChangeDialog = true"
        label="Change"
      />
    </div>

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Password</Label>
        <span class="text-muted text-sm"> Change your password to login to your account </span>
      </div>
      <UButton
        color="neutral"
        variant="outline"
        @click="showPasswordChangeDialog = true"
        label="Change"
      />
    </div>

    <!-- Email dialog -->
    <ResponsiveDialog v-model:open="showEmailChangeDialog" title="Change Email">
      <p class="text-muted mb-4 text-sm">
        We'll send a confirmation email to the email address you provide to confirm that it's
        really you.
      </p>
      <UForm
        :schema="userEmailSchema"
        ref="emailForm"
        :state="emailFormState"
        @submit="onEmailSubmit"
        class="flex flex-col gap-4"
      >
        <UFormField name="newEmail" label="New Email Address" required>
          <UInput
            v-model="emailFormState.newEmail"
            type="email"
            placeholder="email@example.com"
            class="w-full"
          />
        </UFormField>
      </UForm>

      <template #footer>
        <UButton label="Update Email" loading-auto @click="emailFormRef?.submit()" />
      </template>
    </ResponsiveDialog>

    <!-- Password dialog -->
    <ResponsiveDialog v-model:open="showPasswordChangeDialog" title="Change Password">
      <UForm
        :schema="userPasswordUpdateSchema"
        :state="passwordState"
        ref="passwordForm"
        @submit="onPasswordSubmit"
        class="flex flex-col gap-4"
      >
        <UFormField name="currentPassword" label="Current Password" required>
          <UInput
            v-model="passwordState.currentPassword"
            type="password"
            placeholder="Current password"
            class="w-full"
          />
        </UFormField>
        <UFormField name="newPassword" label="New Password" required>
          <UInput
            v-model="passwordState.newPassword"
            type="password"
            placeholder="New password"
            class="w-full"
          />
        </UFormField>
        <UFormField name="newPasswordConfirmation" label="Confirm New Password" required>
          <UInput
            v-model="passwordState.newPasswordConfirmation"
            type="password"
            placeholder="Confirm new password"
            class="w-full"
          />
        </UFormField>
        <UCheckbox
          v-model="passwordState.revokeOtherSessions"
          label="Revoke other sessions"
          size="lg"
        />
      </UForm>

      <template #footer>
        <UButton label="Update Password" loading-auto @click="passwordFormRef?.submit()" />
      </template>
    </ResponsiveDialog>
  </div>
</template>
