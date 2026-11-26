<script setup lang="ts">
import { reactive, unref, useTemplateRef } from "vue";
import z from "zod";
import { useToast } from "@nuxt/ui/composables";
import type { FormSubmitEvent } from "@nuxt/ui";
import { authClient } from "@/lib/authClient.ts";
import { useUser } from "@/lib/queries/user/user-queries";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const section = { name: "SettingsSecurity" };
const redirectUrl = import.meta.env.VITE_FRONTEND_URL + "/dashboard";

const { data: user } = useUser();
const toast = useToast();
const { back } = useOverlay();

const schema = z.object({ newEmail: z.email("Invalid email address") }).refine(
  (data) => {
    const currentEmail = unref(user)?.email?.trim().toLowerCase();
    if (!currentEmail) return true;
    return data.newEmail.trim().toLowerCase() !== currentEmail;
  },
  {
    path: ["newEmail"],
    message: "New email must be different from your current email",
  },
);
type EmailUpdateValues = z.infer<typeof schema>;

const form = useTemplateRef("form");
const state = reactive<EmailUpdateValues>({ newEmail: "" });

async function onSubmit(event: FormSubmitEvent<EmailUpdateValues>) {
  await authClient.changeEmail(
    { newEmail: event.data.newEmail, callbackURL: redirectUrl },
    {
      onError: (error) => {
        console.error("Error changing email:", error);
        toast.add({
          title: "Failed to change email.",
          description: "Please try again later",
          color: "error",
          icon: AppIcons.error,
        });
      },
      onSuccess: () => {
        toast.add({
          title: "Request to change email sent.",
          description: "Confirmation email sent to your new address.",
          color: "success",
        });
        void back(section);
      },
    },
  );
}
</script>

<template>
  <OverlayPage title="Change email" :back-to="section">
    <UForm ref="form" :schema="schema" :state="state" class="flex flex-col gap-5" @submit="onSubmit">
      <UFormField
        name="newEmail"
        label="New email address"
        help="We'll email a confirmation link to this address. The change takes effect once you confirm it."
        required
      >
        <UInput
          v-model="state.newEmail"
          type="email"
          autocomplete="email"
          placeholder="email@example.com"
          class="w-full"
        />
      </UFormField>
    </UForm>

    <template #footer>
      <UButton label="Update email" loading-auto class="justify-center" @click="form?.submit()" />
    </template>
  </OverlayPage>
</template>
