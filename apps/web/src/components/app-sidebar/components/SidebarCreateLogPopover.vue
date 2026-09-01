<script setup lang="ts">
/**
 * SidebarCreateLogPopover — the sidebar's primary action.
 *
 * The trigger matches the design exactly: a full-width bone fill, 40px tall
 * with a 12px radius, reading "+ New activity". It is the only solid primary
 * surface in the whole rail, which is what makes it the obvious thing to press.
 *
 * The design canvases contain no menu for this button, so the panel below is
 * built from the design's own vocabulary rather than invented: mono type label,
 * neutral icon tile, dimmed description.
 *
 * Note on colour: the log-type hues (`option.iconBg` / `option.iconColor`) are
 * deliberately not used here. The design does not colour-code log types — see
 * §1.6 of the migration plan. `useActionOptions` still exposes those fields
 * because MobileCreateLogDrawer has not been migrated yet.
 */
import Icon from "@/components/icons/Icon.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useRouter } from "vue-router";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";

const { actionOptions } = useActionOptions();
const { currentVehicleId } = useCurrentVehicle();

const isOpen = ref(false);

function choose(onClick: () => void) {
  onClick();
  isOpen.value = false;
}

// TEMP: entry point for the stack-route prototype. On desktop the route renders
// as a modal over whatever page is behind it; on mobile it pushes as a page.
const router = useRouter();

function openRefillPage() {
  isOpen.value = false;
  router.push({ name: "RefillNew", state: { vehicleId: currentVehicleId.value } });
}
</script>

<template>
  <UPopover v-model:open="isOpen" :content="{ side: 'right', align: 'start' }">
    <UButton
      :icon="AppIcons.plus"
      label="New activity"
      color="primary"
      variant="solid"
      block
      class="h-10 rounded-xl font-semibold"
    />

    <template #content>
      <div class="flex w-64 flex-col gap-2 p-2">
        <div class="flex flex-col gap-1">
          <UButton
            variant="ghost"
            v-for="option in actionOptions"
            :key="option.label"
            type="button"
            :data-cy="option.cypressDataAttr"
            @click="choose(option.onClick)"
            class="gap-3 h-10 hover:bg-sidebar-accent"
          >
            <Icon :name="option.icon" class="text-toned size-4 group-hover:text-brand" />
            <span class="flex min-w-0 flex-col gap-0.5">
              <span class="text-highlighted text-sm leading-tight font-medium">
                {{ option.label }}
              </span>
            </span>
          </UButton>
        </div>
        <USeparator />

        <!-- TEMP: remove with RefillFormView.vue. -->
        <UButton
          variant="ghost"
          type="button"
          class="border-accented h-10 gap-3 rounded-lg border border-dotted"
          @click="openRefillPage"
        >
          <Icon name="refill" class="text-toned size-4" />
          <span class="text-highlighted text-sm leading-tight font-medium"> Refill as a page </span>
        </UButton>

        <USeparator />

        <AppMonoLabel class="px-2 text-2xs"> esc to close </AppMonoLabel>
      </div>
    </template>
  </UPopover>
</template>
