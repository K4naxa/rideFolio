<script setup lang="ts">
import { formatBytes } from "@repo/validation";
import Label from "@/components/ui/label/Label.vue";
import { useEntitlements } from "@/lib/composables/useEntitlements.ts";

const { entitlements } = useEntitlements();
</script>

<template>
  <section class="flex flex-col gap-6">
    <div class="flex items-center justify-between gap-4">
      <Label>Vehicles</Label>
      <span v-if="entitlements" class="text-sm text-muted">
        {{ entitlements.usedVehicles }} of
        {{ entitlements.maxVehicles === -1 ? "unlimited" : entitlements.maxVehicles }}
      </span>
    </div>

    <div class="flex items-center justify-between gap-4">
      <Label>File storage</Label>
      <span v-if="entitlements" class="text-sm text-muted">
        {{ formatBytes(entitlements.usedFileStorageBytes) }} of
        {{ formatBytes(entitlements.maxFileStorageBytes) }}
      </span>
    </div>
  </section>
</template>
