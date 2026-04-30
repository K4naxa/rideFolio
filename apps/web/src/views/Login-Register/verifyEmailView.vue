<script setup lang="ts">
import CardContent from "@/components/ui/card/CardContent.vue";

import { authClient } from "@/lib/authClient";
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";

const router = useRouter();
const route = useRoute();

// Email passed via router state from RegisterView, or via query param as a fallback
const email = ref<string>((history.state?.email as string) || (route.query.email as string) || "");

const isResending = ref(false);

// Resend cooldown (60 s) — prevents spamming the mail server
const resendCooldown = ref(0);
let cooldownTimer: ReturnType<typeof setInterval> | null = null;
const canResend = computed(() => resendCooldown.value === 0 && !isResending.value);

function clearCooldownTimer() {
  if (cooldownTimer) {
    clearInterval(cooldownTimer);
    cooldownTimer = null;
  }
}

function startCooldown() {
  clearCooldownTimer();
  resendCooldown.value = 60;
  cooldownTimer = setInterval(() => {
    resendCooldown.value--;
    if (resendCooldown.value <= 0) clearCooldownTimer();
  }, 1000);
}

async function checkSessionAndRedirect() {
  const { data } = await authClient.getSession();
  if (data?.user?.emailVerified) {
    router.replace({ name: "Dashboard" });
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
    router.replace({ name: "Register" });
    return;
  }

  // If already verified (e.g. returning to this tab after clicking the link), bounce to dashboard
  const alreadyVerified = await checkSessionAndRedirect();
  if (alreadyVerified) return;

  // Detect verification done in another tab when user returns to this one
  document.addEventListener("visibilitychange", onVisibilityChange);

  // Start cooldown immediately — the signup flow already sent the first email
  startCooldown();
});

onUnmounted(() => {
  clearCooldownTimer();
  document.removeEventListener("visibilitychange", onVisibilityChange);
});

async function resendEmail() {
  if (!canResend.value) return;

  isResending.value = true;

  try {
    await authClient.sendVerificationEmail(
      {
        email: email.value,
        callbackURL: `${window.location.origin}/onboarding`,
      },
      {
        onSuccess: () => {
          toast.success("Verification email sent", {
            description: "Check your inbox for a verification email.",
          });
          startCooldown();
        },
      },
    );
  } catch (error) {
    console.error("Error sending verification email:", error);
    toast.error("Failed to send verification email", {
      description: "Please try again later.",
    });
  }

  isResending.value = false;
}
</script>

<template>
  <main class="flex min-h-dvh flex-col p-2">
    <div class="mb-4 flex items-center justify-between">
      <UButton variant="link" to="/login" color="neutral" icon="i-lucide-chevron-left" class="">
        Back to login
      </UButton>

      <UColorModeButton />
    </div>
    <UContainer class="flex w-full flex-col items-center gap-4 md:max-w-md">
      <UIcon name="i-lucide-mail" class="text-primary bg-primary/10 size-14 rounded p-3" />
      <h1>Verify your email</h1>
      <div class="w-full space-y-2 text-center">
        <p class="text-muted">We sent a verification link to</p>
        <p class="text-primary" :title="email" data-cy="verify-email-address">
          {{ email }}
        </p>
      </div>

      <CardContent class="flex flex-col gap-5">
        <div class="mt-6 flex flex-col items-center">
          <p class="text-muted-foreground text-sm">Didn't receive the link?</p>
          <UButton
            variant="ghost"
            class="w-full"
            :disabled="!canResend"
            @click="resendEmail"
            loadingAuto
            data-cy="resend-email"
            icon="i-lucide-rotate-ccw"
            :label="resendCooldown > 0 ? 'Resend in ' + resendCooldown + 's' : 'Resend verification email'"
          >
            <span v-if="isResending">Sending…</span>
            <span v-else-if="resendCooldown > 0">Resend available in {{ resendCooldown }}s</span>
            <span v-else>Resend verification email</span>
          </UButton>
        </div>
      </CardContent>
    </UContainer>
  </main>
</template>
