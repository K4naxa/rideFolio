<script setup lang="ts">
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import RedeemCodeForm from "@/modals/Settings/tabs/accountTab/components/RedeemCodeForm.vue";
</script>

<template>
  <!-- The form carries its own submit and its success state, so no footer. -->
  <OverlayPage title="Redeem a promo code" :back-to="{ name: 'SettingsPlan' }">
    <RedeemCodeForm />
  </OverlayPage>
</template>
