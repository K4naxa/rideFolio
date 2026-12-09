<script setup lang="ts">
import { reactive } from "vue";
import { userEmailSchema, type UserEmailInput } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { authClient } from "@/lib/authClient.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";
import { useCountdown } from "@vueuse/core";

const toast = useToast();
const formState = reactive<UserEmailInput>({
  email: "",
});

const COOLDOWN_TIME = 60;
const {
  remaining: remainingCountdown,
  start: startCountdown,
  isActive: countdownIsActive,
} = useCountdown(COOLDOWN_TIME);

async function onSubmit(event: FormSubmitEvent<UserEmailInput>) {
  console.log(event.data);

  try {
    await authClient.requestPasswordReset({
      email: event.data.email,
      redirectTo: "/reset-password",
    });
    toast.add({
      title: "Reset link sent!",
      description: "Check your email for the reset link.",
      color: "success",
      icon: AppIcons.check,
    });
    startCountdown();
  } catch (error) {
    toast.add({
      title: "Couldn't send the reset link",
      description: "Something went wrong, please try again later.",
      color: "error",
      icon: AppIcons.error,
    });
    console.error("Error sending password reset email:", error);
  }
}
</script>

<template>
  <main class="flex min-h-app flex-col p-2">
    <div class="absolute top-0 right-2 left-2 mb-4 flex items-center justify-between safe-top">
      <UButton variant="link" to="/login" color="neutral" :icon="AppIcons.chevronLeft" class="">
        Back to login
      </UButton>

      <UColorModeButton />
    </div>
    <UContainer class="flex max-w-sm flex-1 flex-col items-center justify-center">
      <div class="w-full max-w-xs space-y-6">
        <header class="flex flex-col items-center gap-2 text-center">
          <AppLogo class="mx-auto size-14" />
          <h1 class="text-xl">Forgot your password?</h1>
        </header>
        <UForm :state="formState" :schema="userEmailSchema" @submit="onSubmit" class="space-y-4 text-center">
          <UFormField name="email" label="Email">
            <UInput v-model="formState.email" placeholder="Enter your email" class="w-full" />
          </UFormField>
          <UButton
            :disabled="countdownIsActive"
            variant="soft"
            color="neutral"
            size="lg"
            loadingAuto
            type="submit"
            label="Send Reset Link"
            class="w-full justify-center"
          >
            <template #trailing>
              <span v-if="countdownIsActive" class="text-sm text-muted"> {{ remainingCountdown }}s </span>
            </template>
          </UButton>

          <ULink to="/login" color="neutral" class="text-sm"> Back to login </ULink>
        </UForm>
      </div>
    </UContainer>
  </main>
</template>

<style scoped></style>
