<script setup lang="ts">
import AccountSection from "@/modals/Settings/tabs/accountTab/AccountSection.vue";
import DangerSection from "@/modals/Settings/components/DangerSection.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import { useUser } from "@/lib/queries/user/user-queries";

const { data: user } = useUser();
</script>

<template>
  <div class="flex flex-col">
    <div class="flex flex-col gap-10">
      <!-- Who is signed in. min-w-0 so a long email truncates instead of widening the page. -->
      <div class="flex items-center gap-4">
        <UserAvatar :name="user?.name" :image="user?.image" class="size-14 rounded-xl" class-fallback="text-base" />
        <div class="min-w-0">
          <p class="text-default truncate text-lg leading-tight font-semibold">{{ user?.name }}</p>
          <p class="text-muted truncate text-sm">{{ user?.email }}</p>
        </div>
      </div>

      <AccountSection />
      <!-- Moves to a Data & privacy tab once data export exists. -->
      <DangerSection />
    </div>
  </div>
</template>
