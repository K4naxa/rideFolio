<script setup lang="ts">
import { reactive, ref } from "vue";
import { userPasswordSchema } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { authClient } from "@/lib/authClient.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";
import { z } from "zod";
import { useRoute, useRouter } from "vue-router";
import FormError from "@/components/forms/FormError.vue";

const passwordResetSchema = z
  .object({
    newPassword: userPasswordSchema.shape.password,
    newPasswordConfirmation: userPasswordSchema.shape.password,
    token: z.string(),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirmation, {
    message: "Passwords do not match",
    path: ["newPasswordConfirmation"],
  });

type PasswordResetValues = z.infer<typeof passwordResetSchema>;

const route = useRoute();
const router = useRouter();
const toast = useToast();
const formState = reactive<PasswordResetValues>({
  newPassword: "",
  newPasswordConfirmation: "",
  token: typeof route.query.token === "string" ? route.query.token : "",
});

const formError = ref<string | undefined>(undefined);

async function onSubmit(event: FormSubmitEvent<PasswordResetValues>) {
  await authClient.resetPassword(
    {
      newPassword: event.data.newPassword,
      token: event.data.token,
    },
    {
      onError: ({ error }) => {
        if (error.status === 400 && error.code === "INVALID_TOKEN") {
          formError.value = "Invalid or expired token";
          return;
        } else {
          toast.add({
            title: "Couldn't reset password",
            description: "Something went wrong, please try again later.",
            color: "error",
            icon: AppIcons.error,
          });
          console.log(
            "Something went wrong: ",
            error.message.split(" ").slice(0, 3).join(" ") + "...",
          );
        }
      },
      onSuccess: async () => {
        toast.add({
          title: "Password reset successful!",
          description: "Your password has been reset. You can now log in with your new password.",
          color: "success",
          icon: AppIcons.check,
        });

        await router.push({ name: "login" });
      },
    },
  );
}
</script>

<template>
  <main class="flex min-h-svh flex-col p-2">
    <div class="mb-4 flex items-center justify-between">
      <UButton variant="link" to="/login" color="neutral" :icon="AppIcons.chevronLeft" class="">
        Back to login
      </UButton>

      <UColorModeButton />
    </div>
    <UContainer class="flex flex-1 flex-col items-center justify-center">
      <div class="w-full max-w-md space-y-6 lg:space-y-8">
        <header class="flex flex-col items-center gap-2 text-center">
          <h1>Reset your password</h1>
          <p class="text-muted">Enter your new password below.</p>
        </header>
        <UForm
          :state="formState"
          :schema="passwordResetSchema"
          @submit="onSubmit"
          class="space-y-4"
        >
          <FormError :message="formError" v-if="formError" />

          <UFormField name="newPassword" label="New Password" required>
            <UInput
              v-model="formState.newPassword"
              placeholder="Enter a new password"
              type="password"
              class="w-full"
            />
          </UFormField>
          <UFormField name="newPasswordConfirmation" label="Confirm New Password" required>
            <UInput
              v-model="formState.newPasswordConfirmation"
              placeholder="Confirm your new password"
              type="password"
              class="w-full"
            />
          </UFormField>

          <UButton
            color="neutral"
            size="lg"
            loadingAuto
            type="submit"
            label="Change Password"
            class="w-full justify-center"
          />
        </UForm>
      </div>
    </UContainer>
  </main>
</template>
