<script setup lang="ts">
import { reactive } from "vue";
import { emailSchema, type EmailSchemaValues } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { authClient } from "@/lib/authClient.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";
import { useCountdown } from "@vueuse/core";

const toast = useToast();
const formState = reactive<EmailSchemaValues>({
  email: "",
});

const COOLDOWN_TIME = 60;
const {
  remaining: remainingCountdown,
  start: startCountdown,
  isActive: countdownIsActive,
} = useCountdown(COOLDOWN_TIME);

async function onSubmit(event: FormSubmitEvent<EmailSchemaValues>) {
  console.log(event.data);

  try {
    await new Promise((resolve) => setTimeout(resolve, 5000));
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
  <main class="b flex min-h-dvh flex-col p-2">
    <div class="mb-4 flex items-center justify-between">
      <UButton variant="link" to="/login" color="neutral" :icon="AppIcons.chevronLeft" class="">
        Back to login
      </UButton>

      <UColorModeButton />
    </div>
    <UContainer class="flex flex-1 flex-col items-center justify-center">
      <div class="w-full max-w-md space-y-6 lg:space-y-8">
        <header class="flex flex-col items-center gap-2 text-center">
          <h1>Forgot Password?</h1>
          <p class="text-muted-foreground">Enter your email address to reset your password.</p>
        </header>
        <UForm :state="formState" :schema="emailSchema" @submit="onSubmit" class="space-y-4">
          <UFormField name="email" label="Email">
            <UInput v-model="formState.email" placeholder="Enter your email" class="w-full" />
          </UFormField>
          <UButton
            :disabled="countdownIsActive"
            color="neutral"
            size="lg"
            loadingAuto
            type="submit"
            label="Send Reset Link"
            class="w-full justify-center"
          >
            <template #trailing>
              <span v-if="countdownIsActive" class="text-muted-foreground text-sm"> {{ remainingCountdown }}s </span>
            </template>
          </UButton>
        </UForm>
      </div>
    </UContainer>
  </main>
</template>

<style scoped></style>
