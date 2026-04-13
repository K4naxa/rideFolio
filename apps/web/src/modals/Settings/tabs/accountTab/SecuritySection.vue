<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Button from "../../../../components/ui/button/Button.vue";
import Checkbox from "../../../../components/ui/checkbox/Checkbox.vue";
import Label from "../../../../components/ui/label/Label.vue";
import Spinner from "../../../../components/ui/spinner/Spinner.vue";
import { authClient } from "@/lib/authClient.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { passwordUpdateSchema, type PasswordUpdateValues } from "@repo/validation";
import { Field, Form } from "vee-validate";
import { ref } from "vue";
import { toast } from "vue-sonner";
import z from "zod";
import FormInput from "@/components/forms/FormInput.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";

const { user } = useCurrentUser();
const redirectUrl = import.meta.env.VITE_FRONTEND_URL + "/dashboard";

const showPasswordChangeDialog = ref(false);
const showEmailChangeDialog = ref(false);

const isPasswordChanging = ref(false);
const passwordFormRef = ref<InstanceType<typeof Form> | null>(null);

const isEmailChanging = ref(false);
const emailFormRef = ref<InstanceType<typeof Form> | null>(null);

async function onPasswordChangeSubmit(values: PasswordUpdateValues) {
  isPasswordChanging.value = true;

  try {
    await authClient.changePassword(
      { ...values },
      {
        onError: (error) => {
          if (error && error.error?.code === "INVALID_PASSWORD") {
            passwordFormRef.value?.setFieldError("currentPassword", "Incorrect password");
          } else {
            console.error("Error changing password:", error);
            toast.error("Failed to change password. Please try again.");
          }
        },
        onSuccess: () => {
          toast.success("Password updated successfully.");
          showPasswordChangeDialog.value = false;
          passwordFormRef.value?.resetForm();
        },
      },
    );
  } finally {
    isPasswordChanging.value = false;
  }
}

const emailSchema = z.object({
  newEmail: z.email("Invalid email address"),
});

async function onEmailChangeSubmit(values: z.infer<typeof emailSchema>) {
  await authClient.changeEmail(
    { ...values, callbackURL: redirectUrl },

    {
      onError: (error) => {
        console.error("Error changing email:", error);
        toast.error("Failed to change email. Please try again.");
      },
      onSuccess: () => {
        toast.success("Request to change email sent. ", {
          description: "Confirmation email sent to your new address.",
        });
        showEmailChangeDialog.value = false;
      },
    },
  );
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <SectionHeader>Security</SectionHeader>

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Email</Label>
        <span class="text-muted-foreground text-sm">
          {{ user?.email }}
        </span>
      </div>
      <Button variant="outline" @click="showEmailChangeDialog = true" type="button" size="sm">Change</Button>
    </div>

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Password</Label>
        <span class="text-muted-foreground text-sm"> Change your password to login to your account </span>
      </div>
      <Button variant="outline" @click="showPasswordChangeDialog = true" type="button" size="sm">Change</Button>
    </div>

    <!-- Email dialog -->
    <ResponsiveFormDialog
      :open="showEmailChangeDialog"
      @update:open="(val) => (showEmailChangeDialog = val)"
      title="Change Email"
      description="We'll send a confirmation email to the email address you provide to confirm that it's really you"
    >
      <template #default>
        <Form
          name="emailChange"
          ref="emailFormRef"
          :validation-schema="emailSchema"
          :initial-values="{ newEmail: '' }"
          @submit="(values) => onEmailChangeSubmit(values as z.infer<typeof emailSchema>)"
          class="flex flex-col gap-4"
        >
          <FormInput name="newEmail" type="email" placeholder="New email address" />
        </Form>
      </template>

      <template #footer>
        <Button variant="outline" type="button" @click="showEmailChangeDialog = false"> Cancel </Button>
        <Button @click="emailFormRef?.$el.requestSubmit()" type="button" :disabled="isEmailChanging">
          Update Email
        </Button>
      </template>
    </ResponsiveFormDialog>

    <!-- Password dialog -->
    <ResponsiveFormDialog
      :open="showPasswordChangeDialog"
      @update:open="(val) => (showPasswordChangeDialog = val)"
      title="Change Password"
      description="Update your account password. Make sure it's strong and secure."
    >
      <template #default>
        <Form
          name="PasswordChange"
          ref="passwordFormRef"
          :validation-schema="passwordUpdateSchema"
          :initial-values="{
            currentPassword: '',
            newPassword: '',
            newPasswordConfirmation: '',
            revokeOtherSessions: true,
          }"
          @submit="(values) => onPasswordChangeSubmit(values as PasswordUpdateValues)"
          class="flex flex-col gap-4"
        >
          <FormInput
            type="password"
            name="currentPassword"
            placeholder="Current password"
            autocomplete="current-password"
          />

          <FormInput type="password" name="newPassword" placeholder="New password" autocomplete="new-password" />
          <FormInput
            type="password"
            name="newPasswordConfirmation"
            placeholder="Confirm new password"
            autocomplete="new-password"
          />
          <Field v-slot="{ value, handleChange }" name="revokeOtherSessions">
            <Label class="flex items-center gap-2">
              <Checkbox class="size-5" :model-value="value" @update:model-value="handleChange" />
              <p class="font-semibold">Log out other sessions</p>
            </Label>
          </Field>
        </Form>
      </template>
      <template #footer>
        <Button variant="outline" type="button" @click="showPasswordChangeDialog = false"> Cancel </Button>
        <Button type="button" @click="passwordFormRef?.$el.requestSubmit()" :disabled="isPasswordChanging">
          <span v-if="isPasswordChanging" class="flex items-center gap-2"> <Spinner /> Updating </span>
          <span v-else>Update Password</span>
        </Button>
      </template>
    </ResponsiveFormDialog>
  </div>
</template>
