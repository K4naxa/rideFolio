<script setup lang="ts">
/**
 * LegalPage — the layout for /terms and /privacy. Documents in a left rail, the
 * text in a measured centre column, an "On this page" scrollspy on the right.
 * At lg the contents list moves into the left rail; below lg both rails collapse
 * into a sticky bar showing the current section, with a contents menu.
 *
 * The content's LegalSections fill the section registry provided here.
 */
import { computed, onMounted, provide, reactive } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import type { DropdownMenuItem } from "@nuxt/ui";
import { AppIcons } from "@/assets/AppIcons.ts";
import AppLogo from "@/components/icons/AppLogo.vue";
import Icon from "@/components/icons/Icon.vue";
import "./legal-prose.css";
import { legalContextKey, type LegalContext, type LegalDocId } from "./legalContext.ts";
import { legalDocumentList, legalDocuments } from "./legalDocuments.ts";
import { useActiveSection } from "./composables/useActiveSection.ts";
import LegalBackLink from "./components/LegalBackLink.vue";
import LegalToc from "./components/LegalToc.vue";

const props = defineProps<{ doc: LegalDocId }>();
const route = useRoute();
const router = useRouter();

const ctx: LegalContext = reactive({ sections: [] });
provide(legalContextKey, ctx);

const document = computed(() => legalDocuments[props.doc]);
const sections = computed(() => ctx.sections);

const active = useActiveSection(computed(() => ctx.sections.map((s) => s.id)));
const activeIndex = computed(() => ctx.sections.findIndex((s) => s.id === active.value));

const tocItems = computed<DropdownMenuItem[]>(() =>
  ctx.sections.map((s, i) => ({
    label: `${i + 1}. ${s.title}`,
    onSelect: () => router.replace({ hash: `#${s.id}` }),
  })),
);

function scrollToTop() {
  window.scrollTo({ top: 0 });
}

// A cold deep link (/privacy#cookies) is scrolled by the router before the web
// font lands, and the reflow that follows pushes the section off its mark.
// Re-anchor once fonts are in. 88 matches the router's hash offset.
onMounted(async () => {
  if (!route.hash) return;
  await window.document.fonts.ready;
  const el = window.document.getElementById(route.hash.slice(1));
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 88, behavior: "instant" });
});
</script>

<template>
  <div class="min-h-app">
    <!-- Desktop header -->
    <header class="hidden border-b border-default lg:block">
      <div class="mx-auto flex h-14 max-w-page items-center gap-3 px-8">
        <RouterLink to="/" class="flex items-center gap-2 font-semibold text-highlighted">
          <AppLogo class="size-5" />
          RideFolio
        </RouterLink>
        <span class="text-dimmed">/</span>
        <span class="text-muted">Legal</span>
        <div class="ml-auto flex items-center gap-1">
          <LegalBackLink />
          <UColorModeButton />
        </div>
      </div>
    </header>

    <!-- Mobile sticky bar -->
    <div class="sticky top-(--sticky-top) z-20 border-b border-default surface-1 lg:hidden">
      <div class="flex h-13 items-center gap-1 px-2">
        <LegalBackLink icon-only />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-highlighted">{{ document.title }}</p>
          <p class="truncate text-xs text-muted">
            {{ activeIndex >= 0 ? `${activeIndex + 1}. ${sections[activeIndex]?.title}` : "Contents" }}
          </p>
        </div>
        <UDropdownMenu :items="tocItems" :content="{ align: 'end' }" :ui="{ content: 'max-h-[60vh] w-72' }">
          <UButton :icon="AppIcons.chevronDown" variant="ghost" color="neutral" trailing label="Contents" size="sm" />
        </UDropdownMenu>
      </div>
    </div>

    <div
      class="mx-auto grid max-w-page gap-x-12 px-5 lg:grid-cols-[12rem_minmax(0,1fr)] lg:px-8 xl:grid-cols-[12rem_minmax(0,1fr)_15rem]"
    >
      <!-- Left rail -->
      <aside class="hidden lg:block">
        <div class="sticky top-0 max-h-app space-y-8 overflow-y-auto pt-14 pb-10">
          <nav aria-label="Legal documents">
            <p class="mb-3 mono-label">Documents</p>
            <ul class="space-y-0.5">
              <li v-for="doc in legalDocumentList" :key="doc.id">
                <RouterLink
                  :to="doc.path"
                  class="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm"
                  :class="
                    doc.id === document.id
                      ? 'bg-elevated font-medium text-highlighted'
                      : 'text-muted hover:bg-elevated hover:text-highlighted'
                  "
                  :aria-current="doc.id === document.id ? 'page' : undefined"
                >
                  <Icon :name="doc.id === 'terms' ? 'fileText' : 'shieldCheck'" class="size-4 shrink-0" />
                  {{ doc.title }}
                </RouterLink>
              </li>
            </ul>
          </nav>
          <LegalToc class="xl:hidden" :sections="sections" :active="active" />
        </div>
      </aside>

      <!-- Article -->
      <main class="min-w-0 pt-8 pb-24 lg:pt-14">
        <article class="max-w-[44rem]">
          <header class="mb-12">
            <h1 class="text-3xl leading-tight text-highlighted sm:text-4xl">{{ document.title }}</h1>
            <p class="mt-3 text-base text-muted sm:text-lg">{{ document.lede }}</p>
            <p class="mt-5 text-sm text-dimmed">
              Last updated <time :datetime="document.updatedIso">{{ document.updated }}</time>
            </p>
          </header>

          <div class="space-y-10">
            <slot />
          </div>

          <footer
            class="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-default pt-6 text-sm text-muted"
          >
            <span>
              Questions?
              <a :href="`mailto:${document.contact}`" class="text-highlighted underline underline-offset-4">
                {{ document.contact }}
              </a>
            </span>
            <UButton
              variant="ghost"
              color="neutral"
              size="sm"
              :icon="AppIcons.arrowUp"
              label="Back to top"
              @click="scrollToTop"
            />
          </footer>
        </article>
      </main>

      <!-- Right rail -->
      <aside class="hidden xl:block">
        <div class="sticky top-0 max-h-app overflow-y-auto pt-14 pb-10">
          <LegalToc :sections="sections" :active="active" />
        </div>
      </aside>
    </div>
  </div>
</template>
