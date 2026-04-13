<script setup lang="ts">
import Button from "@/components/ui/button/Button.vue";
import Card from "@/components/ui/card/Card.vue";
import CardContent from "@/components/ui/card/CardContent.vue";
import CardHeader from "@/components/ui/card/CardHeader.vue";
import Icon from "@/components/icons/Icon.vue";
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
  <main class="grid min-h-screen place-items-center p-2">
    <div class="w-full max-w-sm">
      <Card class="bg-card">
        <CardHeader class="flex flex-col items-center text-center">
          <div class="bg-primary/10 mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full">
            <svg class="text-primary h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 class="text-xl font-semibold">Check your email</h1>
          <p class="text-muted-foreground text-sm text-balance">We sent a verification link to</p>
          <p
            class="text-foreground bg-muted mt-2 w-full truncate rounded-md px-3 py-2 text-center text-sm font-medium"
            :title="email"
            data-cy="verify-email-address"
          >
            {{ email }}
          </p>
          <p class="text-muted-foreground text-xs">The link expires in 24 hours.</p>
        </CardHeader>

        <CardContent class="flex flex-col gap-5">
          <div class="flex flex-col gap-2">
            <p class="text-muted-foreground text-xs">Didn't receive it?</p>
            <Button
              type="button"
              variant="outline"
              class="w-full"
              :disabled="!canResend"
              @click="resendEmail"
              data-cy="resend-email"
            >
              <span v-if="isResending">Sending…</span>
              <span v-else-if="resendCooldown > 0">Resend available in {{ resendCooldown }}s</span>
              <span v-else>Resend verification email</span>
            </Button>
            <p class="text-muted-foreground text-center text-xs">Also check your spam folder — it happens.</p>
          </div>

          <p class="text-muted-foreground text-center text-sm">
            <Button variant="link" as-child class="flex h-auto items-center gap-2 p-0 text-sm">
              <router-link to="/register"><Icon name="arrowLeft" /> Use a different email</router-link>
            </Button>
          </p>
        </CardContent>
      </Card>
    </div>
  </main>
</template>
