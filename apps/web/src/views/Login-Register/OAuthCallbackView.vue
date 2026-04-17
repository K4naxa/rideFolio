<script setup lang="ts">
import { onMounted, ref } from "vue";

const stranded = ref(false);

onMounted(() => {
  const params = new URLSearchParams(window.location.search);
  const error = params.get("error");
  const errorDescription = params.get("error_description");

  const message = {
    type: "rideFolio:oauth-link-result" as const,
    ok: !error,
    error,
    errorDescription,
  };

  // If there's no opener, this tab was opened directly — don't trap the user here.
  if (!window.opener || window.opener.closed) {
    stranded.value = true;
    return;
  }

  try {
    window.opener.postMessage(message, window.location.origin);
  } catch {
    /* opener gone — fall through to self-close attempt */
  }

  // Give the message loop one tick to deliver before closing.
  setTimeout(() => {
    window.close();
  }, 50);
});
</script>

<template>
  <div class="bg-background text-muted-foreground flex min-h-screen items-center justify-center px-6 text-sm">
    <template v-if="stranded">
      <div class="max-w-sm text-center">
        <p class="text-foreground text-base font-medium">Sign-in complete</p>
        <p class="mt-2">You can close this tab and return to rideFolio.</p>
      </div>
    </template>
    <template v-else>
      <p>Completing sign-in…</p>
    </template>
  </div>
</template>