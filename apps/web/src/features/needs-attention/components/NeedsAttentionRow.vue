<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { cn } from "@/lib/utils.ts";
import { useModalStore } from "@/stores/modal.ts";
import type { LogIconType } from "@/components/icons/LogTypeIcon.vue";
import type { IconProps } from "@/components/icons/Icon.vue";
import type { AttentionItem, AttentionSeverity } from "../lib/attentionItem.ts";

const props = defineProps<{
  item: AttentionItem;
  /** Resolved by the list — a single-vehicle garage doesn't need the name repeated. */
  showVehicleName?: boolean;
}>();

const modalStore = useModalStore();
const router = useRouter();

// Reminders have no log type of their own yet, so they borrow the service tint with a bell.
const typeIcon: Record<AttentionItem["source"], { type: LogIconType; icon?: IconProps["name"] }> = {
  todo: { type: "todo" },
  reminder: { type: "service", icon: "bell" },
};

const deadlineTone: Record<AttentionSeverity, string> = {
  overdue: "text-error",
  soon: "text-warning",
  upcoming: "text-muted",
};

const label = computed(() =>
  [props.item.title, props.showVehicleName && props.item.vehicleName, props.item.detail].filter(Boolean).join(", "),
);

// Todos have a detail dialog, so opening one keeps the dashboard behind it; other sources navigate.
function open() {
  if (props.item.source === "todo") modalStore.onOpen("todoDetails", props.item.recordId);
  else router.push(props.item.to);
}
</script>

<template>
  <li class="row-divider-inset">
    <button
      type="button"
      :aria-label="label"
      class="hover:bg-muted focus-visible:ring-primary flex w-full cursor-pointer items-center gap-3 rounded px-2 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
      @click="open"
    >
      <LogTypeIcon v-bind="typeIcon[item.source]" class="shrink-0" />

      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="truncate leading-snug" :class="item.severity === 'upcoming' ? 'text-muted' : 'text-highlighted'">
          {{ item.title }}
        </span>
        <span v-if="showVehicleName && item.vehicleName" class="text-sm text-dimmed truncate">{{
          item.vehicleName
        }}</span>
      </div>

      <span
        :class="
          cn('mono-data ml-auto inline-flex shrink-0 items-center gap-1 text-[13px]', deadlineTone[item.severity])
        "
      >
        <Icon :name="item.icon" class="size-3 shrink-0" />
        {{ item.detail }}
      </span>
    </button>
  </li>
</template>
