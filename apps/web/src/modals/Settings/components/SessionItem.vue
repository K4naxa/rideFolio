<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import Badge from "@/components/ui/badge/Badge.vue";
import Button from "@/components/ui/button/Button.vue";

import { MonitorIcon, SmartphoneIcon, TabletIcon } from "lucide-vue-next";
import { UAParser } from "ua-parser-js";
import { computed } from "vue";

interface SessionCardProps {
  session: {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    userId: string;
    expiresAt: Date;
    token: string;
    ipAddress?: string | null;
    userAgent?: string | null;
  };
  isCurrent?: boolean;
}

const props = defineProps<SessionCardProps>();
const emits = defineEmits<{
  RevokeSession: [sessionToken: string];
}>();

// Parse user agent once using computed
const userAgentInfo = computed(() => {
  if (!props.session.userAgent) return null;
  const parser = new UAParser(props.session.userAgent);
  return parser.getResult();
});

// Get browser information
const browserInformation = computed(() => {
  if (!userAgentInfo.value) return "Unknown Device";

  const { browser, os } = userAgentInfo.value;
  const browserName = browser.name || null;
  const osName = os.name || null;

  if (!browserName && !osName) return "Unknown Device";
  if (!browserName) return osName;
  if (!osName) return browserName;

  return `${browserName} on ${osName}`;
});

function formatDate(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}
</script>

<template>
  <div class="group py-3">
    <div class="flex items-start gap-3">
      <div class="bg-muted grid size-9 shrink-0 place-items-center rounded-lg">
        <SmartphoneIcon v-if="userAgentInfo?.device.type === 'mobile'" class="size-4" />
        <TabletIcon v-else-if="userAgentInfo?.device.type === 'tablet'" class="size-4" />
        <MonitorIcon v-else class="size-4" />
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium">{{ browserInformation }}</span>
          <Badge v-if="props.isCurrent" variant="default" class="text-xs">Current</Badge>
        </div>
        <p class="text-muted-foreground mt-0.5 text-xs">
          Last active {{ formatDate(props.session.updatedAt) }}
        </p>
      </div>

      <Button
        v-if="!props.isCurrent"
        variant="ghost"
        type="button"
        size="sm"
        aria-label="Log out session"
        @click="emits('RevokeSession', props.session.token)"
        class="text-muted-foreground hover:text-destructive shrink-0 transition-opacity md:opacity-0 md:group-hover:opacity-100"
      >
        <Icon name="trash" class="size-4" />
        <span class="sr-only md:not-sr-only">Remove</span>
      </Button>
    </div>
  </div>
</template>
