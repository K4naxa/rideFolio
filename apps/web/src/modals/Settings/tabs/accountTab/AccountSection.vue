<script setup lang="ts">
import Label from "../../../../components/ui/label/Label.vue";
import { useUser } from "@/lib/queries/user/user-queries";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import AccountTabChangeAvatar from "@/modals/Settings/tabs/accountTab/components/accountTabChangeAvatar.vue";

const { data: user } = useUser();
</script>

<template>
  <div class="flex flex-col gap-6">
    <section-header>Account</section-header>

    <AccountTabChangeAvatar />

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Username</Label>
        <span class="text-sm text-muted">{{ user?.name }}</span>
      </div>
      <UButton color="neutral" variant="outline" :to="{ name: 'SettingsUsername' }" label="Change" />
    </div>
  </div>
</template>
