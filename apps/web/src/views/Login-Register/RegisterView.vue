<script lang="ts" setup>
import { authClient } from "@/lib/authClient";
import { RegisterSchema } from "@repo/validation";
import { computed, reactive, ref, useTemplateRef } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables";
import { z } from "zod";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useSocialAccounts } from "@/lib/composables/useSocialAccounts.ts";
import FormError from "@/components/forms/FormError.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const refinedSchema = RegisterSchema.safeExtend({
  password: z.string("required").min(8, "Password must be at least 8 characters long"),
  confirmPassword: z.string("required").min(8, "Password must be at least 8 characters long"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const route = useRoute();
const callbackUrl = computed(() => {
  const candidate = route.query.callbackUrl;
  const nextPath = Array.isArray(candidate) ? candidate[0] : candidate;

  return typeof nextPath === "string" && nextPath.startsWith("/") ? nextPath : "/dashboard";
});

const { signInWith, activeProvider } = useSocialAccounts();
async function onGoogleLogin() {
  const ok = await signInWith("google");
  if (ok) await router.push(callbackUrl.value);
}
const router = useRouter();
const toast = useToast();

const authError = ref<string | null>(null);

type RegisterFormValues = z.infer<typeof refinedSchema>;
const formRef = useTemplateRef("form");

function clearAuthError() {
  authError.value = null;
}

const formState = reactive<RegisterFormValues>({
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
});

async function onSubmitForm(event: FormSubmitEvent<RegisterFormValues>) {
  clearAuthError();

  await authClient.signUp.email(
    {
      email: event.data.email,
      password: event.data.password,
      name: event.data.username,
    },
    {
      onError: ({ error }) => {
        if (error.status === 422 && error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
          formRef.value?.setErrors([{ name: "email", message: "Email already in use" }]);
          return;
        }

        const message = error.message || "Registration failed, please try again.";
        authError.value = message;
        toast.add({
          title: "Registration failed",
          description: message,
          color: "error",
          icon: AppIcons.error,
        });
      },
      onSuccess() {
        router.push({
          name: "Verify Email",
          state: { email: event.data.email },
        });
      },
    },
  );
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
    <UContainer class="flex flex-1 flex-col items-center justify-center">
      <div class="w-full max-w-md space-y-6">
        <header class="flex flex-col items-center gap-2 text-center">
          <h1>Create your account</h1>
          <p class="text-muted-foreground">Enter your details to create your account</p>
        </header>

        <FormError :message="authError" v-if="authError" />

        <UForm ref="form" :schema="refinedSchema" :state="formState" @submit="onSubmitForm" class="w-full space-y-5">
          <UFormField name="email" label="Email">
            <UInput
              v-model="formState.email"
              type="email"
              placeholder="Enter your email"
              class="w-full"
              data-testid="email-input"
            />
          </UFormField>

          <UFormField name="password" label="Password" help="Must be at least 8 characters long">
            <UInput
              v-model="formState.password"
              type="password"
              placeholder="Enter your password"
              class="w-full"
              data-testid="password-input"
            />
          </UFormField>

          <UFormField name="confirmPassword" label="Confirm Password">
            <UInput
              v-model="formState.confirmPassword"
              type="password"
              placeholder="Confirm your password"
              class="w-full"
              data-testid="confirm-password-input"
            />
          </UFormField>

          <UFormField name="username" label="Username" help="This will be your public display name">
            <UInput
              v-model="formState.username"
              placeholder="Enter your username"
              class="w-full"
              data-testid="username-input"
            />
          </UFormField>

          <UButton
            type="submit"
            class="w-full justify-center"
            size="lg"
            label="Register"
            loading-auto
            data-testid="submit"
          />
        </UForm>
        <USeparator label="or continue with" />
        <UButton
          variant="subtle"
          color="neutral"
          label="Login with Google"
          size="lg"
          icon="i-simple-icons:google"
          class="w-full justify-center gap-2.5"
          :disabled="activeProvider === 'google'"
          @click="onGoogleLogin"
        />
      </div>
    </UContainer>

    <div class="bottom-safe-area flex items-center justify-center px-2.5">
      <div
        class="text-muted-foreground [&_a:hover]:text-primary mt-2 text-center text-xs text-balance [&_a]:underline [&_a]:underline-offset-4"
      >
        By using this service, you agree to our
        <RouterLink to="/terms">Terms of Service</RouterLink> and <RouterLink to="/privacy">Privacy Policy</RouterLink>.
      </div>
    </div>
  </main>
</template>
