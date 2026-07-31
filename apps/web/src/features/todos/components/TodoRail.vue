<script setup lang="ts">
import { ref } from "vue";

// TODO: workload is still placeholder data — wire to the real priority split.
const filterOptions = ref([{ label: "Overdue", value: "overdue", disabled: false, active: false }]);
</script>

<template>
  <!--
    Desktop-only companion column. It sticks below the app header and the vehicle
    nav, hence the two custom properties in `--rail-top`.
  -->
  <aside
    class="[--rail-top:calc(var(--header-height,0px)+var(--vehicle-nav-height))] p-4 hidden lg:block lg:self-start sticky top-(--rail-top) h-[calc(100svh-var(--rail-top))] overflow-y-auto overscroll-contain rounded-none border-l space-y-6"
  >
    <section class="space-y-3">
      <SectionHeader>Workload</SectionHeader>

      <div class="grid grid-cols-[4rem_1fr] items-center">
        <AppMonoLabel>High</AppMonoLabel>
        <UProgress color="primary" :modelValue="22" />
      </div>
      <div class="grid grid-cols-[4rem_1fr] items-center">
        <AppMonoLabel color="neutral">Medium</AppMonoLabel>
        <UProgress color="info" :modelValue="18" />
      </div>
      <div class="grid grid-cols-[4rem_1fr] items-center">
        <AppMonoLabel>Low</AppMonoLabel>
        <UProgress :ui="{ indicator: 'bg-primary/30' }" :modelValue="60" />
      </div>
    </section>

    <section class="space-y-2">
      <SectionHeader>Filters</SectionHeader>

      <!-- Page-specific filters (the all-vehicles page puts its vehicle picker here). -->
      <slot name="filters" />

      <div class="flex flex-wrap gap-2 w-full">
        <UButton
          v-for="option in filterOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
          :disabled="option.disabled"
          :active="option.active"
          variant="soft"
          color="neutral"
          activeColor="primary"
          activeVariant="solid"
          @click="option.active = !option.active"
          class="uppercase mono-label text-2xs"
        />
      </div>
    </section>
  </aside>
</template>
