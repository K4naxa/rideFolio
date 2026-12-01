<script setup lang="ts">
/**
 * /admin/users/:userId/gift — gift one active benefit campaign to a user.
 * A campaign is given once per user, so ones they already have are shown but
 * can't be picked. GrantsService applies the same rules as redeeming a code.
 */
import { computed, reactive, ref, useTemplateRef } from "vue";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import {
  adminGrantBenefitSchema,
  formatBytes,
  type AdminBenefitCampaign,
  type AdminGrantBenefitInput,
} from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { applyServerError } from "@/lib/api.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import FormError from "@/components/forms/FormError.vue";
import FetchError from "@/components/ui/FetchError.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import { useAdminUser, useAdminUserCampaigns } from "../queries/admin-users-queries.ts";
import { useAdminUserGift } from "../queries/admin-users-mutations.ts";

const props = defineProps<{ userId: string }>();

const toast = useToast();
const { close } = useOverlay();
const { data: user } = useAdminUser(() => props.userId);
const { data: campaigns, isPending, isError, isFetching, refetch } = useAdminUserCampaigns(() => props.userId);
const { mutateAsync: gift } = useAdminUserGift();

const formRef = useTemplateRef("form");
const formError = ref<string | null>(null);
const state = reactive<Partial<AdminGrantBenefitInput>>({ campaignId: undefined });

// "+1 vehicle · +1 GB storage · 30 days"
function grantSummary(campaign: AdminBenefitCampaign) {
  const { extraVehicles, extraFileStorageBytes } = campaign.grants;
  return [
    extraVehicles && `+${extraVehicles} ${extraVehicles === 1 ? "vehicle" : "vehicles"}`,
    extraFileStorageBytes && `+${formatBytes(extraFileStorageBytes)} storage`,
    campaign.grantDurationDays ? `${campaign.grantDurationDays} days` : "Permanent",
  ]
    .filter(Boolean)
    .join(" · ");
}

const items = computed(() =>
  (campaigns.value ?? []).map((campaign) => ({
    value: campaign.id,
    label: campaign.name,
    description: grantSummary(campaign),
    disabled: campaign.held,
    campaign,
  })),
);
const allHeld = computed(() => items.value.every((item) => item.disabled));

async function onSubmit(event: FormSubmitEvent<AdminGrantBenefitInput>) {
  formError.value = null;
  try {
    await gift({ userId: props.userId, ...event.data });
    toast.add({ title: `Benefit gifted to ${user.value?.name ?? "the user"}`, color: "success" });
    close();
  } catch (error) {
    applyServerError(error, formRef, formError);
  }
}
</script>

<template>
  <OverlayPage
    dismiss="close"
    title="Gift a benefit"
    description="Extra vehicles or storage from an active campaign."
    content-class="max-w-lg"
  >
    <div v-if="user" class="flex items-center gap-3 rounded-xl border border-default px-3 py-2.5">
      <UserAvatar :name="user.name" :image="user.image" class="size-9 rounded-lg" />
      <div class="flex min-w-0 flex-col">
        <span class="truncate text-sm font-medium text-highlighted">{{ user.name }}</span>
        <span class="truncate text-xs text-muted">{{ user.email }}</span>
      </div>
    </div>

    <div v-if="isPending" class="flex flex-col gap-2" aria-busy="true">
      <span class="sr-only">Loading campaigns</span>
      <USkeleton v-for="i in 2" :key="i" class="h-16 rounded-lg" />
    </div>

    <FetchError
      v-else-if="isError"
      title="Couldn't load campaigns"
      message="Try again in a moment."
      :refetch="refetch"
      :is-fetching="isFetching"
    />

    <UEmpty
      v-else-if="!items.length"
      variant="naked"
      :icon="AppIcons.gift"
      title="No active campaigns"
      description="Start or reactivate a benefit campaign to gift one."
    />

    <UForm
      v-else
      ref="form"
      :schema="adminGrantBenefitSchema"
      :state="state"
      class="flex flex-col gap-4"
      @submit="onSubmit"
    >
      <FormError :message="formError" />

      <UFormField label="Benefit" name="campaignId">
        <URadioGroup v-model="state.campaignId" :items="items" variant="card" class="w-full">
          <template #label="{ item }">
            <span class="flex items-center gap-2">
              {{ item.label }}
              <UBadge v-if="item.disabled" size="sm" variant="soft" color="neutral" class="rounded-full">
                Already given
              </UBadge>
            </span>
          </template>
          <template #description="{ item }">
            <span class="mono-data block">{{ item.description }}</span>
            <span class="block">Shown to them as “{{ item.campaign.displayName }}”</span>
          </template>
        </URadioGroup>
      </UFormField>

      <button type="submit" class="hidden" />
    </UForm>

    <template v-if="items.length" #footer>
      <UButton
        label="Gift benefit"
        color="primary"
        variant="solid"
        :icon="AppIcons.gift"
        :disabled="allHeld"
        loading-auto
        class="w-full justify-center sm:w-auto"
        @click="formRef?.submit()"
      />
    </template>
  </OverlayPage>
</template>
