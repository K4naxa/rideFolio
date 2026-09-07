<script setup lang="ts">
import { authClient } from "@/lib/authClient";
import { onMounted, onUnmounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useCountdown } from "@vueuse/core";

const router = useRouter();
const route = useRoute();
const toast = useToast();

// Email passed via router state from RegisterView, or via query param as a fallback
const email = ref<string>((history.state?.email as string) || (route.query.email as string) || "");

const { start, isActive: cooldownIsActive, remaining } = useCountdown(60);

async function checkSessionAndRedirect() {
  const { data } = await authClient.getSession();
  if (data?.user?.emailVerified) {
    await router.replace({ name: "Dashboard" });
    return true;
  }
  return false;
}

function onVisibilityChange() {
  if (document.visibilityState === "visible") {
    checkSessionAndRedirect();
  }
}

onMounted(async () => {
  if (!email.value) {
    await router.replace({ name: "Register" });
    return;
  }

  // If already verified (e.g. returning to this tab after clicking the link), bounce to dashboard
  const alreadyVerified = await checkSessionAndRedirect();
  if (alreadyVerified) return;

  // Detect verification done in another tab when user returns to this one
  document.addEventListener("visibilitychange", onVisibilityChange);

  // Start cooldown immediately — the signup flow already sent the first email
  start();
});

onUnmounted(() => {
  document.removeEventListener("visibilitychange", onVisibilityChange);
});

async function resendEmail() {
  if (cooldownIsActive.value) return;

  try {
    await authClient.sendVerificationEmail(
      {
        email: email.value,
        callbackURL: `${window.location.origin}/onboarding`,
      },
      {
        onSuccess: () => {
          toast.add({
            title: "Verification email sent",
            description: "Check your inbox for a verification email.",
            color: "success",
            icon: AppIcons.check,
          });
          start();
        },
      },
    );
  } catch (error) {
    console.error("Error sending verification email:", error);
    toast.add({
      title: "Failed to send verification email",
      description: "Please try again later.",
      color: "error",
      icon: AppIcons.error,
    });
  }
}
</script>

<template>
  <main class="flex min-h-svh flex-col">
    <div class="mb-4 flex items-center justify-between p-2">
      <UButton variant="link" to="/login" color="neutral" :icon="AppIcons.chevronLeft" class="">
        Back to login
      </UButton>

      <UColorModeButton />
    </div>
    <UContainer class="flex max-w-lg flex-1 flex-col items-center justify-center space-y-6">
      <UIcon :name="AppIcons.mail" class="text-primary bg-primary/10 size-14 rounded p-3" />
      <h1>Verify your email</h1>
      <div class="w-full space-y-2 text-center">
        <p class="text-muted">
          We have sent you an email with a link to verify your email address.
        </p>

        <p class="text-default" :title="email" data-cy="verify-email-address">
          {{ email }}
        </p>
      </div>

      <USeparator />

      <div class="flex flex-col items-center">
        <p class="text-muted text-sm">Didn't receive the link?</p>
        <UButton
          variant="ghost"
          class="w-full"
          :disabled="cooldownIsActive"
          @click="resendEmail"
          loadingAuto
          data-cy="resend-email"
          :icon="AppIcons.retry"
          :label="cooldownIsActive ? 'Resend in ' + remaining + 's' : 'Resend verification email'"
        />
      </div>
    </UContainer>
    <div class="bottom-safe-area flex items-center justify-center px-2.5">
      <div
        class="text-muted [&_a:hover]:text-primary mt-2 text-center text-xs text-balance [&_a]:underline [&_a]:underline-offset-4"
      >
        By using this service, you agree to our
        <RouterLink to="/terms">Terms of Service</RouterLink> and
        <RouterLink to="/privacy">Privacy Policy</RouterLink>.
      </div>
    </div>
  </main>
</template>
