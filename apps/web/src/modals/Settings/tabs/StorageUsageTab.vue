<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import DialogDescription from "@/components/ui/dialog/DialogDescription.vue";
import DialogHeader from "@/components/ui/dialog/DialogHeader.vue";
import DialogTitle from "@/components/ui/dialog/DialogTitle.vue";
import StorageBreakdownElement from "@/modals/Settings/components/StorageBreakdownElement.vue";
import StorageUsageSection from "@/modals/Settings/components/StorageUsageSection.vue";
import VehicleSlotElement from "@/modals/Settings/components/VehicleSlotElement.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";
</script>

<template>
  <DialogHeader class="sr-only">
    <DialogTitle>Storage usage</DialogTitle>
    <DialogDescription>
      See how much storage space your files are using and manage your storage plan.
    </DialogDescription>
  </DialogHeader>

  <div class="flex flex-col gap-10">
    <section>
      <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <StorageUsageSection />
        <StorageBreakdownElement />
      </div>
    </section>

    <VehicleSlotElement />

    <!--    <section class="from-primary/8 to-primary/0 rounded-xl border border-primary/20 bg-gradient-to-b p-5">-->
    <!--      <div class="flex items-center gap-4">-->
    <!--        <div class="bg-primary/12 grid size-10 shrink-0 place-items-center rounded-lg">-->
    <!--          <Icon name="subscription" class="text-primary" />-->
    <!--        </div>-->
    <!--        <div class="flex-1">-->
    <!--          <h3>Unlock more</h3>-->
    <!--          <p class="text-muted-foreground text-sm">Upgrade your plan for more storage and vehicle slots.</p>-->
    <!--        </div>-->
    <!--      </div>-->
    <!--      <Button class="mt-5 w-full">Upgrade plan</Button>-->
    <!--    </section>-->
  </div>
</template>
