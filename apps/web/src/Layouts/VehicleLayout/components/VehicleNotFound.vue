<script setup lang="ts">
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import { RouterLink } from "vue-router";
</script>

<template>
  <Empty data-testid="vehicle-not-found" class="min-h-[60svh]">
    <EmptyContent>
      <EmptyMedia variant="icon">
        <Icon name="carFront" class="text-muted" />
      </EmptyMedia>
      <EmptyTitle>Vehicle not available</EmptyTitle>
      <EmptyDescription>
        This vehicle doesn't exist, or it isn't shared with you anymore.
      </EmptyDescription>
      <Button as-child variant="default">
        <RouterLink to="/dashboard">
          <Icon name="home" class="mr-2" />
          Back to dashboard
        </RouterLink>
      </Button>
    </EmptyContent>
  </Empty>
</template>
