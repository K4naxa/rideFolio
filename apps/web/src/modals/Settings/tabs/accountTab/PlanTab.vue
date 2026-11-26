<script setup lang="ts">
import Label from "@/components/ui/label/Label.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import { useUser } from "@/lib/queries/user/user-queries";
import RedeemCodeForm from "@/modals/Settings/tabs/accountTab/components/RedeemCodeForm.vue";

const { data: user } = useUser();
</script>

<template>
  <div class="flex flex-col gap-10">
    <div class="flex items-center justify-between gap-4">
      <Label>Current plan</Label>
      <span class="text-muted text-sm">{{ user?.subscriptionPlan.name ?? "—" }}</span>
    </div>

    <!-- Billing (payment method, invoices) goes between these two sections. -->

    <section class="flex flex-col gap-6">
      <SectionHeader>Promo code</SectionHeader>
      <RedeemCodeForm />
    </section>
  </div>
</template>
