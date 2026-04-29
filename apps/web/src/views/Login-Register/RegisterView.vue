<script lang="ts" setup>
import { authClient } from "@/lib/authClient";
import { RegisterSchema } from "@repo/validation";
import { useForm } from "vee-validate";
import { computed, reactive, ref, useTemplateRef } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { z } from "zod";
import LoginTabs from "./components/LoginTabs.vue";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useSocialAccounts } from "@/lib/composables/useSocialAccounts.ts";
import FormError from "@/components/forms/FormError.vue";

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

const authError = ref<string | null>(null);

type RegisterFormValues = z.infer<typeof refinedSchema>;
const formRef = useTemplateRef("form");
const form = useForm<RegisterFormValues>({
  validationSchema: refinedSchema,
  initialValues: {
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  },
});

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
        toast.error("Registration failed", {
          description: message,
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
  <main class="grid min-h-dvh place-items-center p-2">
    <div class="w-full max-w-sm md:max-w-xl">
      <div class="flex flex-col gap-4">
        <LoginTabs />

        <UPageCard
          class="bg-elevated/50"
          title="Create your account"
          description="Fill the following fields to create a new account"
          :ui="{
            title: 'text-xl sm:text-2xl',
            description: ' text-base',
            wrapper: 'items-center mb-2',
            body: 'text-center',
          }"
        >
          <FormError :message="authError" v-if="authError" />

          <UForm ref="form" :schema="refinedSchema" :state="formState" @submit="onSubmitForm" class="space-y-5">
            <UFormField name="username" label="Username" hint="Visible to other users">
              <UInput v-model="formState.username" variant="subtle" placeholder="Enter your username" class="w-full" />
            </UFormField>

            <UFormField name="email" label="Email">
              <UInput
                v-model="formState.email"
                variant="subtle"
                type="email"
                placeholder="Enter your email"
                class="w-full"
              />
            </UFormField>

            <UFormField name="password" label="Password">
              <UInput
                v-model="formState.password"
                variant="subtle"
                type="password"
                placeholder="Enter your password"
                class="w-full"
              />
            </UFormField>

            <UFormField name="confirmPassword" label="Confirm Password">
              <UInput
                v-model="formState.confirmPassword"
                type="password"
                variant="subtle"
                placeholder="Confirm your password"
                class="w-full"
              />
            </UFormField>

            <UButton type="submit" class="w-full justify-center" label="Register" loading-auto />
          </UForm>
          <USeparator class="my-2" label="or continue with" />
          <UButton
            variant="subtle"
            color="neutral"
            label="Login with Google"
            icon="i-simple-icons:google"
            class="justify-center gap-2.5"
            :disabled="activeProvider === 'google'"
            @click="onGoogleLogin"
          />
        </UPageCard>
        <div
          class="text-muted-foreground [&_a:hover]:text-primary text-center text-xs [&_a]:underline [&_a]:underline-offset-4"
        >
          By using this service, you agree to the
          <RouterLink to="/terms">Terms of Service</RouterLink> and
          <RouterLink to="/privacy">Privacy Policy</RouterLink>.
        </div>
      </div>
    </div>
  </main>
</template>
