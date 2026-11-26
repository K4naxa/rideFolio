<script setup lang="ts">
import SectionHeader from "@/components/ui/SectionHeader.vue";
import SecuritySection from "@/modals/Settings/tabs/accountTab/SecuritySection.vue";
import ConnectionsTab from "@/modals/Settings/tabs/ConnectionsTab.vue";
import SessionsTab from "@/modals/Settings/tabs/SessionsTab.vue";
</script>

<template>
  <div class="flex flex-col gap-10">
    <SecuritySection />

    <section class="flex flex-col gap-6">
      <SectionHeader>Linked accounts</SectionHeader>
      <ConnectionsTab />
    </section>

    <section class="flex flex-col gap-6">
      <SectionHeader>Sessions</SectionHeader>
      <SessionsTab />
    </section>
  </div>
</template>
