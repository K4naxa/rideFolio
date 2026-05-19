<script setup lang="ts">
import { loginSchema, type LoginSchemaValues } from "@repo/validation";
import { computed, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { authClient } from "@/lib/authClient";
import FormError from "@/components/forms/FormError.vue";

import { useSocialAccounts } from "@/lib/composables/useSocialAccounts.ts";
import type { FormSubmitEvent } from "@nuxt/ui";

const route = useRoute();
const router = useRouter();

const { signInWith, activeProvider } = useSocialAccounts();

async function onGoogleLogin() {
  const ok = await signInWith("google");
  if (ok) await router.push(callbackUrl.value);
}

const authError = ref<string | null>(null);
const callbackUrl = computed(() => {
  const candidate = route.query.callbackUrl;
  const nextPath = Array.isArray(candidate) ? candidate[0] : candidate;

  return typeof nextPath === "string" && nextPath.startsWith("/") ? nextPath : "/dashboard";
});

const formState = reactive<LoginSchemaValues>({
  email: "",
  password: "",
  rememberMe: true,
});

function clearAuthError() {
  authError.value = null;
}

async function onSubmitForm(payload: FormSubmitEvent<LoginSchemaValues>) {
  clearAuthError();
  await authClient.signIn.email(
    {
      email: payload.data.email,
      password: payload.data.password,
      rememberMe: payload.data.rememberMe,
    },
    {
      onError({ error }) {
        if (error.code === "EMAIL_NOT_VERIFIED") {
          router.push({
            name: "Verify Email",
            state: { email: payload.data.email },
          });
          return;
        }
        authError.value = error.message || "Please check your email and password and try again.";
        formState.password = "";
      },
      onSuccess() {
        router.push(callbackUrl.value);
      },
    },
  );
}
</script>

<template>
  <main class="flex min-h-dvh flex-col p-2">
    <div class="mb-4 flex w-full items-center justify-end">
      <UColorModeButton />
    </div>
    <UContainer class="w-full md:max-w-md">
      <div class="flex flex-col items-center gap-4">
        <h1>Sign in to Ridefolio</h1>
        <FormError :message="authError" v-if="authError" />

        <UForm
          :schema="loginSchema"
          :state="formState"
          @submit="onSubmitForm"
          :validateOn="[]"
          class="w-full space-y-5"
        >
          <UFormField name="email" label="Email">
            <UInput
              v-model="formState.email"
              placeholder="Enter your email"
              type="email"
              class="w-full"
              data-testid="email-input"
            />
          </UFormField>

          <UFormField name="password" label="Password">
            <template #hint>
              <ULink to="/forgot-password" tabindex="-1">Forgot password?</ULink>
            </template>
            <UInput
              v-model="formState.password"
              placeholder="Enter your password"
              type="password"
              class="w-full"
              data-testid="password-input"
            />
          </UFormField>

          <UButton type="submit" label="Continue" loading-auto class="w-full justify-center" data-testid="submit" />
        </UForm>

        <USeparator label="or" />
        <UButton
          variant="subtle"
          color="neutral"
          label="Login with Google"
          icon="i-simple-icons:google"
          class="w-full justify-center gap-2.5"
          :disabled="activeProvider === 'google'"
          @click="onGoogleLogin"
          data-testid="google-login"
        />

        <p class="text-muted-foreground text-center text-sm">
          New to Ridefolio?
          <UButton variant="link" to="/register" label="Create an account" />
        </p>
      </div>

      <div
        class="text-muted-foreground [&_a:hover]:text-primary mt-2 text-center text-xs text-balance [&_a]:underline [&_a]:underline-offset-4"
      >
        By using this service, you agree to our
        <RouterLink to="/terms">Terms of Service</RouterLink> and <RouterLink to="/privacy">Privacy Policy</RouterLink>.
      </div>
    </UContainer>
  </main>
</template>
