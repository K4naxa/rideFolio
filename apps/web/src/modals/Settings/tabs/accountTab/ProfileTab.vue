<script setup lang="ts">
import AccountSection from "@/modals/Settings/tabs/accountTab/AccountSection.vue";
import DangerSection from "@/modals/Settings/components/DangerSection.vue";
</script>

<template>
  <div class="flex flex-col">
    <div class="flex flex-col gap-10">
      <AccountSection />
      <!-- Moves to a Data & privacy tab once data export exists. -->
      <DangerSection />
    </div>
  </div>
</template>
