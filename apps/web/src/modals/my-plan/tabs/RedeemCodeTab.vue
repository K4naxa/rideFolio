<script setup lang="ts">
import { useRedeemCodeMutation } from "@/lib/queries/grants/grant-mutations.ts";
import z from "zod";
import FormInput from "@/components/forms/FormInput.vue";
import { useForm } from "vee-validate";
import { type ClientUserGrant, redeemCodeSchema } from "@repo/validation";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ref } from "vue";
import { isAxiosError } from "axios";
import Icon from "@/components/icons/Icon.vue";
import { formatBytes, formatDateTime } from "@/lib/utils.ts";

const { mutateAsync: redeemCode, isPending } = useRedeemCodeMutation();
const toast = useToast();
type tab = "success" | "form";
const activeWindow = ref<tab>("form");

const codeValidationSchema = z.object({
  code: redeemCodeSchema,
});

const { handleSubmit, setFieldError, setFieldValue } = useForm({
  validationSchema: codeValidationSchema,
  initialValues: {
    code: "",
  },
});

const redeemedGrant = ref<ClientUserGrant | null>(null);

const onSubmit = handleSubmit(async (values) => {
  const code = values.code;

  await redeemCode(code, {
    onSuccess: (data) => {
      redeemedGrant.value = data.data;
      setFieldValue("code", "");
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
            setFieldError("code", "Invalid code");
            return;
          case 429:
            setFieldError("code", "Too many retries. Please try again later.");
            return;
          case 409:
            setFieldError("code", "Code already redeemed");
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
});
</script>

<template>
  <Transition name="fade">
    <template v-if="activeWindow === 'form'">
      <form @submit.prevent="onSubmit">
        <div class="flex flex-col gap-4">
          <FormInput name="code" label="Promo code" type="text" placeholder="Enter your code" autofocus />
          <Button type="submit" :disabled="isPending">
            <span v-if="isPending"> <Spinner class="mr-2" /> Redeeming </span>
            <span v-else>Redeem code</span>
          </Button>
        </div>
      </form>
    </template>

    <template v-else-if="activeWindow === 'success'">
      <div class="flex flex-col items-center justify-center gap-4 py-8 text-center" v-if="redeemedGrant">
        <div class="bg-primary/10 flex size-16 items-center justify-center rounded-full">
          <Icon name="check" class="text-primary size-8" />
        </div>
        <div>
          <h3 class="text-foreground text-xl font-semibold">{{ redeemedGrant.name }}</h3>
          <p class="text-muted-foreground mt-2 text-sm">
            {{ redeemedGrant.description || "Code successfully redeemed!" }}
          </p>
        </div>

        <div
          class="bg-muted mt-2 w-full rounded-lg p-4 text-left"
          v-if="redeemedGrant.grantedValues.extraVehicles || redeemedGrant.grantedValues.extraFileStorageBytes"
        >
          <h4 class="text-foreground mb-3 text-sm font-medium">Rewards unlocked:</h4>
          <ul class="text-muted-foreground space-y-2 text-sm">
            <li v-if="redeemedGrant.grantedValues.extraVehicles" class="flex items-center gap-2">
              <Icon name="plus" class="size-4" />
              {{ redeemedGrant.grantedValues.extraVehicles }} Extra Vehicles
            </li>
            <li v-if="redeemedGrant.grantedValues.extraFileStorageBytes" class="flex items-center gap-2">
              <Icon name="plus" class="size-4" />
              {{ formatBytes(redeemedGrant.grantedValues.extraFileStorageBytes) }} Extra File Storage Space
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

        <Button class="mt-4 w-full text-white" variant="secondary" @click="activeWindow = 'form'">
          Redeem another code
        </Button>
      </div>
    </template>
  </Transition>
</template>
