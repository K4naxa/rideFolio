<script setup lang="ts">
import Label from "../../../../components/ui/label/Label.vue";
import { useUser } from "@/lib/queries/user/user-queries";
import SectionHeader from "@/components/ui/SectionHeader.vue";

const { data: user } = useUser();
</script>

<template>
  <div class="flex flex-col gap-6">
    <SectionHeader>Email & password</SectionHeader>

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Email</Label>
        <span class="text-sm text-muted">
          {{ user?.email }}
        </span>
      </div>
      <UButton color="neutral" variant="outline" :to="{ name: 'SettingsEmail' }" label="Change" />
    </div>

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Password</Label>
        <span class="text-sm text-muted"> Change your password to login to your account </span>
      </div>
      <UButton color="neutral" variant="outline" :to="{ name: 'SettingsPassword' }" label="Change" />
    </div>
  </div>
</template>
