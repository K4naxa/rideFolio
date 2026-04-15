<script setup lang="ts">
import AccountSection from "@/modals/Settings/tabs/accountTab/AccountSection.vue";
import DangerSection from "@/modals/Settings/components/DangerSection.vue";
import SecuritySection from "@/modals/Settings/tabs/accountTab/SecuritySection.vue";
</script>

<template>
  <div class="flex flex-col">
    <div class="flex flex-col gap-10">
      <AccountSection />
      <SecuritySection />
      <!-- TODO: Accounts section that lists linked accounts (google, facebook, etc..) -->
      <DangerSection />
    </div>
  </div>
</template>