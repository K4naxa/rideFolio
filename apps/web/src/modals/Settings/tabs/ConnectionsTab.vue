<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

import { authClient } from "@/lib/authClient";
import { type SocialProvider, useSocialAccounts } from "@/lib/composables/useSocialAccounts";

import Button from "@/components/ui/button/Button.vue";
import Icon from "@/components/icons/Icon.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import AlertDialog from "@/components/AlertDialog.vue";

type ProviderId = SocialProvider;

interface ProviderConfig {
  id: ProviderId;
  label: string;
  tagline: string;
}

const providers: ProviderConfig[] = [
  {
    id: "google",
    label: "Google",
    tagline: "Sign in with a Google account linked to your email.",
  },
];

type LinkedAccount = {
  id: string;
  providerId: string;
  accountId: string;
  userId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  scopes: string[];
};

const toast = useToast();

const accountsQuery = useQuery({
  queryKey: ["user", "linked-accounts"] as const,
  queryFn: async (): Promise<LinkedAccount[]> => {
    const res = await authClient.listAccounts();
    if (res.error) throw new Error(res.error.message ?? "Failed to load linked accounts");
    return (res.data ?? []) as LinkedAccount[];
  },
  staleTime: 1000 * 60 * 5,
});

function findAccount(providerId: ProviderId): LinkedAccount | undefined {
  return accountsQuery.data.value?.find((a) => a.providerId === providerId);
}

function labelFor(providerId: ProviderId): string {
  return providers.find((p) => p.id === providerId)?.label ?? providerId;
}

const expandedProvider = ref<ProviderId | null>(null);
function toggleDetails(providerId: ProviderId) {
  expandedProvider.value = expandedProvider.value === providerId ? null : providerId;
}

const { activeProvider: linkingProvider, linkWith } = useSocialAccounts();

async function connectProvider(providerId: ProviderId) {
  const ok = await linkWith(providerId);
  if (ok) {
    toast.add({
      title: `${labelFor(providerId)} connected.`,
      color: "success",
    });
    await accountsQuery.refetch();
  }
}

const pendingUnlink = ref<ProviderId | null>(null);
const isUnlinking = ref(false);

async function confirmUnlink() {
  if (!pendingUnlink.value) return;
  const providerId = pendingUnlink.value;
  const account = findAccount(providerId);
  isUnlinking.value = true;
  try {
    const res = await authClient.unlinkAccount({
      providerId,
      accountId: account?.accountId,
    });
    if (res?.error) {
      toast.add({
        title: res.error.message ?? "Could not disconnect this account.",
        color: "error",
        icon: AppIcons.error,
      });
      return;
    }
    toast.add({
      title: `${labelFor(providerId)} disconnected.`,
      color: "success",
    });
    await accountsQuery.refetch();
    pendingUnlink.value = null;
    if (expandedProvider.value === providerId) expandedProvider.value = null;
  } catch (err) {
    console.error("unlinkAccount failed", err);
    toast.add({
      title: "Could not disconnect this account.",
      color: "error",
      icon: AppIcons.error,
    });
  } finally {
    isUnlinking.value = false;
  }
}

function formatDate(date: Date | string | undefined) {
  if (!date) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(date));
}

function scopeLabel(scope: string) {
  const trimmed = scope.replace(/^https?:\/\/(www\.)?/, "");
  return trimmed.split("/").pop() || scope;
}

const connectedCount = computed(() => providers.filter((p) => findAccount(p.id)).length);
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Intro -->
    <p class="text-muted -mt-2 max-w-lg text-sm">
      Link a third-party account to sign in faster. You'll be able to use either method as long as
      the email matches your rideFolio account.
    </p>

    <!-- Loading -->
    <div
      v-if="accountsQuery.isLoading.value"
      class="text-muted flex items-center gap-2 py-10 text-sm"
    >
      <Spinner /> Loading connections…
    </div>

    <!-- Error -->
    <div
      v-else-if="accountsQuery.isError.value"
      class="border-destructive/30 bg-destructive/5 text-error flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm"
    >
      <Icon name="error" class="mt-0.5 size-4 shrink-0" />
      <div>
        <p class="font-medium">We couldn't load your linked accounts.</p>
        <p class="text-error/80 mt-0.5 text-xs">Please try again in a moment.</p>
      </div>
    </div>

    <!-- Providers list -->
    <ul v-else class="divide-border divide-y overflow-hidden rounded-xl border">
      <li
        v-for="provider in providers"
        :key="provider.id"
        class="bg-elevated group/row"
        :class="expandedProvider === provider.id ? 'bg-default-light' : ''"
      >
        <div class="flex items-center gap-4 px-4 py-3.5">
          <!-- Provider mark -->
          <div
            class="bg-elevated border-default grid size-11 shrink-0 place-items-center rounded-lg border"
            :class="findAccount(provider.id) ? '' : 'opacity-60 saturate-75'"
          >
            <svg
              viewBox="0 0 32 32"
              xmlns="http://www.w3.org/2000/svg"
              class="size-6"
              aria-hidden="true"
            >
              <path
                d="M23.75,16A7.7446,7.7446,0,0,1,8.7177,18.6259L4.2849,22.1721A13.244,13.244,0,0,0,29.25,16"
                fill="#00ac47"
              />
              <path
                d="M23.75,16a7.7387,7.7387,0,0,1-3.2516,6.2987l4.3824,3.5059A13.2042,13.2042,0,0,0,29.25,16"
                fill="#4285f4"
              />
              <path
                d="M8.25,16a7.698,7.698,0,0,1,.4677-2.6259L4.2849,9.8279a13.177,13.177,0,0,0,0,12.3442l4.4328-3.5462A7.698,7.698,0,0,1,8.25,16Z"
                fill="#ffba00"
              />
              <path
                d="M16,8.25a7.699,7.699,0,0,1,4.558,1.4958l4.06-3.7893A13.2152,13.2152,0,0,0,4.2849,9.8279l4.4328,3.5462A7.756,7.756,0,0,1,16,8.25Z"
                fill="#ea4435"
              />
              <path d="M29.25,15v1L27,19.5H16.5V14H28.25A1,1,0,0,1,29.25,15Z" fill="#4285f4" />
            </svg>
          </div>

          <!-- Identity + status -->
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="text-default text-sm font-medium">{{ provider.label }}</span>
              <UBadge variant="soft" color="success" v-if="findAccount(provider.id)">
                <span class="relative flex size-1.5">
                  <span
                    class="bg-success absolute inline-flex size-full animate-ping rounded-full opacity-60"
                  />
                  <span class="bg-success relative inline-flex size-1.5 rounded-full" />
                </span>
                Connected
              </UBadge>
            </div>
            <p class="text-muted mt-1 truncate text-xs">
              <template v-if="findAccount(provider.id)">
                Linked {{ formatDate(findAccount(provider.id)?.createdAt) }}
              </template>
              <template v-else>
                {{ provider.tagline }}
              </template>
            </p>
          </div>

          <!-- Actions -->
          <div class="flex shrink-0 items-center gap-1">
            <template v-if="!findAccount(provider.id)">
              <Button
                variant="default"
                size="sm"
                type="button"
                :disabled="linkingProvider === provider.id"
                @click="connectProvider(provider.id)"
              >
                <Spinner v-if="linkingProvider === provider.id" class="size-3.5" />
                <span v-else>Connect</span>
              </Button>
            </template>

            <template v-else>
              <UButton
                variant="ghost"
                color="neutral"
                @click="toggleDetails(provider.id)"
                :aria-expanded="expandedProvider === provider.id"
                :aria-label="
                  expandedProvider === provider.id
                    ? 'Hide connection details'
                    : 'Show connection details'
                "
              >
                <span class="hidden sm:inline">Details</span>
                <Icon
                  name="chevronDown"
                  class="size-4 transition-transform duration-200"
                  :class="expandedProvider === provider.id && 'rotate-180'"
                />
              </UButton>
              <UButton
                color="error"
                variant="ghost"
                type="button"
                @click="pendingUnlink = provider.id"
              >
                Disconnect
              </UButton>
            </template>
          </div>
        </div>

        <!-- Expandable OAuth details -->
        <Transition
          enter-active-class="grid transition-[grid-template-rows,opacity] duration-250 ease-out"
          enter-from-class="grid-rows-[0fr] opacity-0"
          enter-to-class="grid-rows-[1fr] opacity-100"
          leave-active-class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
          leave-from-class="grid-rows-[1fr] opacity-100"
          leave-to-class="grid-rows-[0fr] opacity-0"
        >
          <div v-if="findAccount(provider.id) && expandedProvider === provider.id" class="grid">
            <div class="overflow-hidden">
              <div class="border-default/70 border-t px-4 pb-5">
                <dl
                  class="grid grid-cols-1 gap-x-8 gap-y-4 pt-4 sm:grid-cols-[max-content_minmax(0,1fr)]"
                >
                  <dt class="text-muted text-xs font-medium tracking-wide uppercase">Provider</dt>
                  <dd class="text-default -mt-3 text-sm sm:mt-0">
                    {{ findAccount(provider.id)?.providerId }}
                  </dd>

                  <dt class="text-muted text-xs font-medium tracking-wide uppercase">Account ID</dt>
                  <dd class="-mt-3 sm:mt-0">
                    <code
                      class="bg-muted text-default/90 inline-block max-w-full truncate rounded px-1.5 py-0.5 font-mono text-xs"
                      :title="findAccount(provider.id)?.accountId"
                    >
                      {{ findAccount(provider.id)?.accountId }}
                    </code>
                  </dd>

                  <dt class="text-muted text-xs font-medium tracking-wide uppercase">Linked on</dt>
                  <dd class="text-default -mt-3 text-sm sm:mt-0">
                    {{ formatDate(findAccount(provider.id)?.createdAt) }}
                  </dd>

                  <dt class="text-muted text-xs font-medium tracking-wide uppercase">
                    Last refreshed
                  </dt>
                  <dd class="text-default -mt-3 text-sm sm:mt-0">
                    {{ formatDate(findAccount(provider.id)?.updatedAt) }}
                  </dd>

                  <template v-if="findAccount(provider.id)?.scopes?.length">
                    <dt class="text-muted self-start text-xs font-medium tracking-wide uppercase">
                      Permissions
                    </dt>
                    <dd class="-mt-3 sm:mt-0">
                      <ul class="flex flex-wrap gap-1.5">
                        <li
                          v-for="scope in findAccount(provider.id)?.scopes"
                          :key="scope"
                          class="bg-muted text-default/80 rounded-full px-2 py-0.5 text-[11px]"
                          :title="scope"
                        >
                          {{ scopeLabel(scope) }}
                        </li>
                      </ul>
                      <p class="text-muted mt-2 text-xs">
                        These are the scopes {{ provider.label }} granted rideFolio during sign-in.
                      </p>
                    </dd>
                  </template>
                </dl>
              </div>
            </div>
          </div>
        </Transition>
      </li>
    </ul>

    <!-- Footnote -->
    <p
      v-if="!accountsQuery.isLoading.value && !accountsQuery.isError.value"
      class="text-muted text-xs"
    >
      {{ connectedCount }} of {{ providers.length }} providers connected · More sign-in options are
      on the way.
    </p>

    <AlertDialog
      :open="!!pendingUnlink"
      @update:open="(v: boolean) => !v && !isUnlinking && (pendingUnlink = null)"
      :title="'Disconnect ' + (pendingUnlink ? labelFor(pendingUnlink) : '') + '?'"
      :onConfirm="confirmUnlink"
      @cancel="pendingUnlink = null"
      confirmText="Disconnect"
    >
      <p class="text-default">
        You won't be able to sign in with {{ pendingUnlink ? labelFor(pendingUnlink) : "" }} until
        you reconnect it.
        <br />
        Make sure you have another way to access your account.
      </p>
    </AlertDialog>
  </div>
</template>
