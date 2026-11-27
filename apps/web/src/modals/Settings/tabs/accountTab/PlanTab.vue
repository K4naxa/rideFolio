<script setup lang="ts">
import Label from "@/components/ui/label/Label.vue";
import { useUser } from "@/lib/queries/user/user-queries";

const { data: user } = useUser();
</script>

<template>
  <div class="flex flex-col gap-10">
    <div class="flex items-center justify-between gap-4 surface-0 rounded-lg p-3">
      <Label>Current plan</Label>
      <span class="text-default font-semibold text-sm">{{ user?.subscriptionPlan.name ?? "—" }}</span>
    </div>

    <!-- Billing (payment method, invoices) goes between these two sections. -->

    <section class="flex flex-col gap-6">
      <div class="flex items-center justify-between gap-4">
        <div class="flex flex-col">
          <Label> Promo Code</Label>
          <span class="text-muted text-sm">Redeem for extra vehicles or storage.</span>
        </div>
        <UButton color="neutral" variant="outline" :to="{ name: 'SettingsRedeemCode' }" label="Redeem" />
      </div>
    </section>
  </div>
</template>
