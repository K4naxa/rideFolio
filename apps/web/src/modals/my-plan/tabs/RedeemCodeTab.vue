<script setup lang="ts">
import { useGrantRedeem } from "@/lib/queries/grants/grant-mutations.ts";
import z from "zod";
import { type ClientUserGrant, redeemCodeSchema } from "@repo/validation";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { reactive, ref, useTemplateRef } from "vue";
import { isAxiosError } from "axios";
import Icon from "@/components/icons/Icon.vue";
import { formatBytes, formatDateTime } from "@/lib/utils.ts";
import type { FormSubmitEvent } from "@nuxt/ui";

const { mutateAsync: redeemCode } = useGrantRedeem();
const toast = useToast();
type tab = "success" | "form";
const activeWindow = ref<tab>("form");

const codeValidationSchema = z.object({
  code: redeemCodeSchema,
});

type CodeValidationValues = z.infer<typeof codeValidationSchema>;

const formRef = useTemplateRef("formRef");
const formState = reactive<CodeValidationValues>({
  code: "",
});

const redeemedGrant = ref<ClientUserGrant | null>(null);

async function onSubmit(event: FormSubmitEvent<CodeValidationValues>) {
  console.log("submitting code", event.data.code);
  await redeemCode(event.data.code, {
    onSuccess: (data) => {
      redeemedGrant.value = data.data;
      formState.code = "";
      activeWindow.value = "success";
      toast.add({
        title: "Code redeemed successfully!",
        color: "success",
      });
    },
    onError: (error) => {
      activeWindow.value = "form";
      if (isAxiosError(error)) {
        const status = error.response?.status;
        switch (status) {
          case 404:
            formRef.value?.setErrors([{ name: "code", message: "Invalid code" }]);
            return;
          case 429:
            formRef.value?.setErrors([
              { name: "code", message: "Too many retries. Please try again later." },
            ]);
            return;
          case 409:
            formRef.value?.setErrors([{ name: "code", message: "Code already redeemed" }]);
            return;
          default:
            toast.add({
              title: "Something went wrong.",
              description: "Please try again later",
              color: "error",
              icon: AppIcons.error,
            });
        }
      } else {
        toast.add({
          title: "Something went wrong. ",
          description: "Please try again later",
          color: "error",
          icon: AppIcons.error,
        });
      }
    },
  });
}
</script>

<template>
  <Transition name="fade">
    <template v-if="activeWindow === 'form'">
      <UForm
        @submit="onSubmit"
        :schema="codeValidationSchema"
        ref="formRef"
        :state="formState"
        class="space-y-4"
        data-testid="redeem-code-form"
      >
        <UFormField name="code" label="Promo code">
          <UInput
            type="text"
            v-model="formState.code"
            placeholder="Enter your code"
            autofocus
            class="w-full"
          />
        </UFormField>

        <UButton loadingAuto type="submit" class="w-full justify-center" label="Redeem code" />
      </UForm>
    </template>

    <template v-else-if="activeWindow === 'success'">
      <div class="flex flex-col items-center justify-center gap-4 text-center" v-if="redeemedGrant">
        <div class="bg-primary/10 flex size-16 items-center justify-center rounded-full">
          <Icon name="check" class="text-brand size-8" />
        </div>
        <div>
          <h3 class="text-foreground text-xl font-semibold">{{ redeemedGrant.name }}</h3>
          <p class="text-muted-foreground mt-2 text-sm">
            {{ redeemedGrant.description || "Code successfully redeemed!" }}
          </p>
        </div>

        <div
          class="bg-muted mt-2 w-full rounded-lg p-4 text-left"
          v-if="
            redeemedGrant.grantedValues.extraVehicles ||
            redeemedGrant.grantedValues.extraFileStorageBytes
          "
        >
          <h4 class="text-foreground mb-3 text-sm font-medium">Rewards unlocked:</h4>
          <ul class="text-muted-foreground space-y-2 text-sm">
            <li v-if="redeemedGrant.grantedValues.extraVehicles" class="flex items-center gap-2">
              <Icon name="plus" class="size-4" />
              {{ redeemedGrant.grantedValues.extraVehicles }} Extra Vehicles
            </li>
            <li
              v-if="redeemedGrant.grantedValues.extraFileStorageBytes"
              class="flex items-center gap-2"
            >
              <Icon name="plus" class="size-4" />
              {{ formatBytes(redeemedGrant.grantedValues.extraFileStorageBytes) }} Extra File
              Storage Space
            </li>
          </ul>
          <div class="text-muted-foreground mt-4 flex items-center gap-2 text-sm">
            <Icon name="calendar" class="size-4" />
            <span v-if="redeemedGrant.expiresAt">
              Valid until
              {{ formatDateTime(redeemedGrant.expiresAt, { dateStyle: "short" }) }}
            </span>
            <span v-else>Valid forever</span>
          </div>
        </div>

        <UButton color="neutral" class="w-full justify-center" @click="activeWindow = 'form'">
          Redeem another code
        </UButton>
      </div>
    </template>
  </Transition>
</template>
