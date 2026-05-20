<script setup lang="ts">
import { authClient } from "@/lib/authClient";

import SessionItem from "@/modals/Settings/components/SessionItem.vue";

import { onMounted, ref } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

type SessionsResponse = Awaited<ReturnType<typeof authClient.listSessions>>;
const otherSessions = ref<SessionsResponse>([]);
const currentSession = ref<SessionsResponse[0]>(null);

const isRefreshing = ref(false);
const toast = useToast();

onMounted(async () => {
  try {
    await refreshSessions();
  } catch (e) {
    console.error("Failed to load sessions:", e);
  }
});

async function refreshSessions() {
  try {
    isRefreshing.value = true;
    const result = await authClient.listSessions();
    const curSession = authClient.useSession();
    otherSessions.value = result.data?.filter((session) => session.token !== curSession.value?.data?.session.token);
    currentSession.value = curSession.value?.data?.session || null;
  } catch {
    toast.add({
      title: "Failed to refresh sessions.",
      description: "Please try again later.",
      color: "error",
      icon: AppIcons.error,
    });
  } finally {
    isRefreshing.value = false;
  }
}

function handleSessionRevoke(sessionToken: string) {
  authClient.revokeSession(
    { token: sessionToken },
    {
      onSuccess: async () => {
        toast.add({
          title: "Session logged out successfully",
          color: "success",
        });

        // Update the session list
        await refreshSessions();
      },
      onError: () => {
        toast.add({
          title: "Failed to log out session.",
          description: "Please try again later.",
          color: "error",
          icon: AppIcons.error,
        });
      },
    },
  );
}
</script>

<template>
  <div class="flex flex-col gap-10">
    <section>
      <header class="mb-5">
        <h3>Current session</h3>
        <p class="text-muted-foreground mt-0.5 text-sm">The device you're using right now</p>
      </header>

      <SessionItem v-if="currentSession" :session="currentSession" :isCurrent="true" />
    </section>

    <section v-if="otherSessions && otherSessions.length > 0">
      <header class="mb-5">
        <h3>Other sessions</h3>
        <p class="text-muted-foreground mt-0.5 text-sm">Other devices logged in to your account</p>
      </header>

      <TransitionGroup
        tag="ul"
        enter-active-class="transition-all duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-1"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-200 ease-out"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
        class="divide-border divide-y"
      >
        <li v-for="session in otherSessions" :key="session.id">
          <SessionItem :session="session" @revoke-session="handleSessionRevoke" />
        </li>
      </TransitionGroup>
    </section>
  </div>
</template>
