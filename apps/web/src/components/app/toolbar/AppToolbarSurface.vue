<script setup lang="ts">
/** Provides the surface to whatever the toolbar renders inside it. */
import { provideToolbarSurface, type ToolbarSurface } from "./toolbarSurface.ts";

const props = defineProps<{ surface: ToolbarSurface }>();
provideToolbarSurface(props.surface);
</script>

<template>
  <div><slot /></div>
</template>
