<script setup lang="ts">
import { loginSchema, type LoginSchemaValues } from "@repo/validation";
import { computed, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { authClient } from "@/lib/authClient";
import FormError from "@/components/forms/FormError.vue";

import LoginTabs from "./components/LoginTabs.vue";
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
  <main class="grid min-h-dvh place-items-center p-2">
    <div class="w-full max-w-sm md:max-w-xl">
      <div class="flex flex-col gap-4">
        <div
          class="border-primary/20 bg-primary/5 flex items-start gap-3 rounded-lg border p-3 text-sm"
          role="status"
          aria-live="polite"
        >
          <span class="relative mt-1 flex size-2 shrink-0" aria-hidden="true">
            <span class="bg-primary absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" />
            <span class="bg-primary relative inline-flex size-2 rounded-full" />
          </span>
          <div class="space-y-0.5">
            <p class="text-foreground font-medium">Ridefolio is in open beta</p>
            <p class="text-muted-foreground">We're accepting new testers</p>
            <p class="text-muted-foreground">We are shipping updates often, expect occasional brief downtime.</p>
          </div>
        </div>

        <LoginTabs />

        <UPageCard
          title="Welcome back"
          description="Log in to your account to continue"
          class="bg-elevated/50"
          :ui="{
            title: 'text-xl sm:text-2xl',
            description: ' text-base',
            wrapper: 'items-center mb-2',
            body: 'text-center',
          }"
        >
          <UButton
            variant="subtle"
            color="neutral"
            label="Login with Google"
            icon="i-simple-icons:google"
            class="justify-center gap-2.5"
            :disabled="activeProvider === 'google'"
            @click="onGoogleLogin"
          />

          <USeparator label="or" class="my-3" />

          <FormError :message="authError" v-if="authError" />

          <UForm :schema="loginSchema" :state="formState" @submit="onSubmitForm" class="w-full space-y-5">
            <UFormField name="email" label="Email">
              <UInput
                v-model="formState.email"
                variant="subtle"
                placeholder="Enter your email"
                type="email"
                class="w-full"
              />
            </UFormField>

            <UFormField name="password" label="Password">
              <template #hint>
                <ULink to="#" disabled tabindex="-1">Forgot password?</ULink>
              </template>
              <UInput
                v-model="formState.password"
                variant="subtle"
                placeholder="Enter your password"
                type="password"
                class="w-full"
              />
            </UFormField>

            <UCheckbox v-model="formState.rememberMe" name="remember" label="Remember me" />

            <UButton type="submit" label="Continue" loading-auto class="w-full justify-center" />
          </UForm>

          <p class="text-muted-foreground text-center text-sm">
            Don't have an account?
            <UButton variant="link" to="/register" label="Sign up" class="cursor-default" />
          </p>
        </UPageCard>

        <div
          class="text-muted-foreground [&_a:hover]:text-primary mt-2 text-center text-xs text-balance [&_a]:underline [&_a]:underline-offset-4"
        >
          By using this service, you agree to our
          <RouterLink to="/terms">Terms of Service</RouterLink> and
          <RouterLink to="/privacy">Privacy Policy</RouterLink>.
        </div>
      </div>
    </div>
  </main>
</template>
