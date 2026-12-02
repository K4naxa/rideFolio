# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

RideFolio is a vehicle logging and statistics tracking app, where users can log their vehicles refills, services, create notes and todo lists. Users can also create groups where they can share access rights to shared vehicles so everyone can create logs and track the shared vehicles. pnpm + Turborepo monorepo:

- `apps/api` — NestJS 11 REST API (`/api` prefix), Prisma 7 + Postgres, Better Auth, BullMQ, Redis, S3 (Garage locally, Hetzner Object Storage in prod)
- `apps/web` — Vue 3 + Vite SPA (PWA), Nuxt UI 4 + Tailwind 4, TanStack Query, Pinia, vue-router
- `packages/validation` (`@repo/validation`) — Zod schemas + shared types, the contract between API and web
- `packages/{eslint,oxlint,prettier,typescript}-config` — shared tooling configs

The root `README.md` is unmodified Turborepo starter boilerplate — ignore it.

## Commands

All turbo tasks run from the repo root; use `--filter api` / `--filter web` to scope.

```bash
docker compose up -d          # Postgres :5432, Redis :6379, Garage (S3) :3900, Mailpit :1025/:8025, RedisInsight :5540
pnpm dev                      # api (:3001) + web (:5173) in watch mode
pnpm build                    # runs `generate` (prisma) first via turbo dependsOn
pnpm lint                     # oxlint --fix then eslint --fix
pnpm lint:ci                  # no --fix; what CI runs
pnpm check-types              # tsc / vue-tsc --build
pnpm test                     # all test tasks
pnpm studio                   # prisma studio
```

### Database

```bash
pnpm --filter api exec prisma generate            # required after schema changes; output is prisma/generated (gitignored)
pnpm --filter api exec prisma migrate dev --name <name>
pnpm --filter api exec prisma migrate deploy
pnpm --filter api seed                            # reference data: vehicle types/parts, service categories, plans, campaigns
pnpm --filter api seed:dev-user                   # dev account + a year of generated history (see apps/api/prisma/seeds/dev/README.md)
pnpm --filter api seed:dev-admin
```

`prisma generate` is a turbo `generate` task that `build`, `test`, `dev`, and `check-types` all depend on. A fresh clone or a schema change needs it before anything typechecks.

### Tests

API (Jest, `*.spec.ts` under `apps/api/src`):

```bash
pnpm --filter api test
pnpm --filter api exec jest src/refill/refills.consumption.service.spec.ts
pnpm --filter api exec jest -t "partial refill"
```

Web — two Vitest projects, split **by file extension**, plus Playwright e2e:

| Suite               | Files                      | Runner                                    |
| ------------------- | -------------------------- | ----------------------------------------- |
| unit                | `src/**/*.test.ts`         | Node, no DOM                              |
| browser (component) | `src/**/*.spec.ts`         | real Chromium via Playwright browser mode |
| e2e                 | `apps/web/tests/*.spec.ts` | Playwright, boots its own stack           |

```bash
pnpm --filter web test                              # both vitest projects, once
pnpm --filter web test:unit                         # watch mode
pnpm --filter web exec vitest run --project browser
pnpm --filter web exec vitest run src/components/ResponsiveTooltip.spec.ts
pnpm --filter web test:e2e                          # spins up docker-compose.test.yml, migrates, seeds, boots api :3101 + web :5174
pnpm --filter web exec playwright test tests/refill-crud.spec.ts --project=chromium
```

Naming a new web test `.spec.ts` puts it in the browser project (needs `playwright install chromium`); `.test.ts` keeps it in Node. Nothing picks up both.

## Architecture

### Validation package is the contract

`@repo/validation` holds every Zod schema and the DTO/response types. The API validates request bodies and params with these schemas through `ZodValidationPipe`; web forms validate against the same schemas (`<UForm :schema="refillSchema">`, or vee-validate `useForm({ validationSchema })` on the older views), and query/mutation functions are typed with the same response types. A field shape changes in one place.

It is consumed from source (`exports.source` → `src/index.ts`) — Vite and ts-jest resolve the TS directly, so there is normally no build step to run when editing it.

### API request path

`Controller → Service → PrismaService`, with two recurring collaborators:

- **`*.transformer.service.ts`** — owns both halves of the DB↔DTO boundary: `DBInclude_*` / `DBSelect_*` methods produce the Prisma include/select, and matching transform methods map the result to the `@repo/validation` type. Some transformers are viewer-scoped (they take `userId`) because fields like `Vehicle.sharedVia` depend on who is asking.
- **`*.repository.service.ts`** — where query composition is non-trivial (vehicles, refills).

Controllers take the session via `@Session() session: UserSession` from `@thallesp/nestjs-better-auth`. `AuthGuard` is a global `APP_GUARD`, so routes are authenticated by default.

### Authorization

Access is data-scoped, not role-scoped. `VehicleAccessPrisma.forUser(userId)` (`src/auth/vehicle-access.prisma.ts`) returns the `WhereInput` for "vehicles this user owns or reaches through a group", and `nestedForUser` does the same for anything hanging off a vehicle. **Every vehicle-scoped query must go through it** — that filter is the authorization check.

Missing and forbidden deliberately return the same `NOT_FOUND_OR_ACCESS_DENIED` payload (`src/exceptions/app-exceptions.ts`, `AppNotFoundException` / `AppForbiddenException`) so existence never leaks. The web side treats 404 and 400 identically via `isResourceUnavailableError` in `src/lib/api.ts`.

Use `AppBadRequestException.fieldError(field, message)` for form-field errors — `applyServerError` on the web side reads `{ message, field }` and pushes it onto the right form field.

### Limits and entitlements

Two independent ceilings, both enforced server-side:

- **Fair-use caps** — hard per-model row limits in `src/limits/limits.constants.ts`, enforced by `LimitsService.enforceRecordLimit`, surfaced as `DATABASE_LIMIT_EXCEEDED`.
- **Entitlements** — plan (`SubscriptionPlan`) plus additive `UserBenefitGrant` campaigns, resolved by `EntitlementService.getEffectiveLimits` into max vehicles and max storage bytes; surfaced as `VEHICLE_LIMIT_EXCEEDED`.

Both error codes are caught centrally by the axios response interceptor in `src/lib/api.ts` and turned into toasts — don't re-handle them per call site.

### Media

Uploads go `MediaAsset` (logical) → `MediaFile` (per-variant rows). Images are processed off-request in a BullMQ queue (`media/image/image-processing.processor.ts`, sharp + blurhash), so a file row exists in a `PENDING` state before its variants do. Access is not stored on the asset: `FileAccessPrisma.forUser` (`media/files/file-access.prisma.ts`) is a `MediaAssetWhereInput` derived from the owner relations (service record → vehicle access, profile images, avatars via shared groups, feedback for admins), used as the filter when fetching a file. `storageOwnerType`/`storageOwnerId` only says who pays for the storage. `S3CleanupService` runs on `@nestjs/schedule` to reap orphans.

Caching is a two-tier Keyv stack (in-memory L1, Redis L2) registered globally in `app.module.ts`.

### Dates

Per `docs/adr/0001-datetime-storage-model.md`: event datetimes are **UTC instants**. Clients send boundary instants for `startDate`/`endDate`; endpoints that decide their own boundaries (timeline windows, month indexes) take an IANA `tz` param and use `@date-fns/tz`. Don't reintroduce floating/wall-clock dates.

### Web: data layer

TanStack Query owns all server state; Pinia stores only hold UI state (`modal`, `theme`, `uiPreference`, per-feature preference stores). Query/mutation hooks live in `src/lib/queries/<domain>/` (or `src/features/<feature>/queries/` for feature-local ones), and **every key comes from `src/lib/queries/queryKeys.ts`** — never inline a key array.

`fetchApi<T>` from `src/lib/api.ts` is the read helper; the shared `api` axios instance carries `withCredentials` and the error interceptor.

### Web: routing, modals and layout

Two distinct overlay mechanisms:

- **Forms (and settings) are overlay routes.** A route with `meta: { presentation: "overlay" }` (keys typed in `src/router/routeMeta.ts`; meta is inherited by child routes) wraps its content in `OverlayPage` (`src/lib/overlay/OverlayPage.vue`): a modal over the page it was opened from on desktop, a full-screen pushed page on mobile. `installOverlayRoutes` (`src/lib/overlay/overlayRoutes.ts`) remembers the background route (the dashboard stands in on a cold load), tracks `window.history.state.position` for push/pop View Transitions on mobile, and backs `useOverlay()` (`close()` leaves the overlay, `back(fallback?)` steps one page). Inside an overlay, read background params with `useRouteParam()`, not `route.params`. `AuthLayout.vue` renders the two panes. Settings sections and their forms are nested overlay routes generated from `src/features/settings/settingsSections.ts`.
- **Detail views are store-driven.** `useModalStore.onOpen(type, itemId)` toggles one of the singleton dialogs mounted in `App.vue`. Route meta also carries `guestOnly` / `requiresAuth`.

`ResponsiveModal` / `ResponsiveDetails` pick modal-vs-drawer from `useIsMobile()`.

Code is mid-migration from `src/modals/` + `src/components/` toward vertical slices in `src/features/<feature>/{components,composables,dialogs,lib,queries,stores}`. New feature work goes in `src/features/`; some dialogs (e.g. `ServiceDetailsDialog.vue`) still live under `src/modals/`.

### Web: styling

Two files own the look. Change them before reaching for one-off classes:

- **`apps/web/vite.config.ts`** holds the per-component Nuxt UI theme (defaults, slots, variants). Buttons default to `neutral` / `outline` / `md`, badges to `neutral` / `soft`, and `UCard` is already the `surface-2` card. Color aliases are `primary: amber`, `neutral: ash`, `info: ash`. Success, warning and error use Nuxt UI's stock scales.
- **`apps/web/src/assets/main.css`** holds tokens and utilities, in numbered sections, each with a comment explaining why.

Tokens and rules:

- **Surface ladder (§3).** There are five solid levels, `--surface-0` (canvas) through `--surface-4` (ceiling). Never build a neutral fill or border from opacity (`bg-muted/50`). The `surface-N` utilities paint a level and rebind `--ui-bg-muted/elevated/accented`, so Nuxt components inside resolve one step up. Levels are absolute: a card nested in a card takes the next number. The layout stacks them like this: canvas → `main` (`surface-1`) → cards (`surface-2`) → menus, popovers and toasts (`surface-3`). Use semantic classes (`bg-default/muted/elevated/accented`, `text-highlighted/default/muted/dimmed`, `border-default/muted/accented`), never raw `ash-*` steps.
- **Activity colors.** `refill`, `service`, `expense`, `note` and `todo` each get one hue, written as `text-x bg-x/10`. Contrast is tuned for exactly that pairing on a card. Use them on items in mixed lists, on eyebrows and badges (`OverlayPage`'s `eyebrow-class`, detail-dialog header badges) and on chart series. Don't put them on single-type section headers.
- **Type.** Inter Variable with retuned weights (medium 510, semibold 590, bold 680). `font-mono` is aliased to the sans face on purpose. Use `mono-label` (uppercase micro caption, `text-2xs`) for metadata captions and `mono-data` (tabular numbers) for values. Headings h1–h4 are styled in `@layer base`.
- **Radii.** `sm` 5px for chips, `md` 8px for controls, `lg` 10px for cards and rows, `xl` 12px for panels, `2xl` 18px for sheets.
- **Motion is opt-in.** `--default-transition-duration` is `0s`, so a bare `transition-*` does nothing until you add `duration-*`. Respect `prefers-reduced-motion`.
- **Layout.** Containers are `max-w-wide` (the default, 1480px), `max-w-page` (1280px) and `max-w-prose`. Fill the window with `h-app` / `min-h-app`, never `h-svh`. Sticky headers pin at `top-(--sticky-top)`, never `top-0`.
- **Other utilities.** `row-divider` / `row-divider-inset` separate rows inside one surface. The rest are `hatch-surface` (placeholder texture), `glass-chip` (chip on a photo), `fade-backdrop` (sticky-bar veil) and `hero-scrim`.
- **Legacy.** The shadcn-era `src/components/ui/*` and the `.inputField` / `.input` classes (main.css §8) are deprecated. Don't add new usages.

Shared components live in `src/components/app/`. Each one opens with a doc comment saying what it is for and what not to use it for. Those comments are the spec, so read them before using the component.

- **List page:** `UContainer` → `AppPageHeader` (h1 plus a one-line description, no actions) → `AppToolbar` → content. The toolbar runs search · filters · sort · Reset ··· primary "New X" action. Each filter is declared once as an `AppToolbarFilter` (a popover on desktop, a bottom-sheet section on phones). Quick toggles go in `#chips` as `AppFilterChip`.
- **Sections:** `AppSectionHeader`. The `section` variant is an h2 sitting outside the card it titles. The `caption` variant is only for sidebar groups and sub-groups inside a panel.
- **Surfaces:** `AppCard` or `UCard`. Never nest cards, and never give each list entry its own card. Use one `padding="none"` card with `row-divider` rows.
- **Rows:** `AppDetailRow` is a label/value fact. `AppMenuRow` inside `AppMenuList` is a choice (a verb). Data lists (nouns) are rows inside a card.
- **Controls:** `AppSegmented` for segmented toggles. `AppFieldChip` plus `ResponsivePopover` for optional form fields. `AppSpinner` for inline loading only; use `USkeleton` when the content's shape is known.
- **Overlays:** forms are overlay routes in `OverlayPage`, with `eyebrow` plus an activity-tinted `eyebrow-class` and `dismiss="close"`. Detail views use `ResponsiveDetails`: a type badge in `#header`, ghost edit/delete icon buttons in `#actions`, and skeletons while loading. Confirmations and other input-free dialogs use `ResponsiveDialog`, with the secondary action first and the primary last.
- **Forms:** `UForm` + `UFormField`. Labels are sentence case, not mono caps. The required asterisk is themed off, so mark the few optional fields with `hint="Optional"`.

Icons go through `src/assets/AppIcons.ts` (lucide) and the `Icon` component.

## Conventions

- Lint is oxlint (`-D correctness`) then eslint, both with `--fix` locally. Prettier config comes from `@repo/prettier-config`.
- API imports use the `src/...` path alias; web uses `@/...`.
- Non-obvious decisions are documented as block comments right above the code (see `vite.config.ts` drawer slots, the notification-definition variance note, `queryKeys.ts`). Follow that habit instead of writing a separate doc.
- CI (`.github/workflows/ci.yml`) runs lint+build, then unit/component tests, then Playwright e2e against `docker-compose.test.yml`. E2E uses ports offset from dev: api :3101, web :5174 (:4173 in CI), Postgres :5433, Redis :6380, Garage :3910, Mailpit :1026.
- `.env` at the repo root; see `.env.example`. `ENCRYPTION_MASTER_KEY` must be exactly 64 hex chars or the API refuses to boot.

## Design Context

### Users

- **Primary audience**: Vehicle enthusiasts who actively track service, refills, and vehicle history
- **Secondary audience**: Everyday drivers managing all kinds of vehicles — cars, motorcycles, tractors, lawnmowers,
  boats, etc.
- **Context**: Users open the app when something happens with their vehicle (refill, service, issue) or to review
  history. They want quick logging and clear overviews, not complexity.
- **Job to be done**: "Keep my vehicles well-maintained and know exactly what's been done, when, and at what cost."

### Brand Personality

- **3 words**: Premium, warm, reliable
- **Voice**: Confident but not cold. Helpful without being patronizing. Like a knowledgeable friend who knows cars.
- **Tone**: Calm, assured, slightly elevated — like a well-kept garage, not a sterile dashboard.
- **Emotional goals**: Confidence & control ("I have everything handled"), calm clarity ("this is easy"), and moments of
  delight ("I enjoy using this").

### Aesthetic Direction

- **Visual tone**: Warm and approachable — friendly but functional, never sterile or clinical
- **References**: Notion, Todoist — warm neutrals, clear hierarchy, content-first but with personality
- **Anti-references**: Avoid cold corporate SaaS aesthetics, cluttered automotive app clichés (dark backgrounds with
  neon gauges), or overly playful/childish design
- **Theme**: An amber accent over warm sand neutrals (`ash`, with `bone` as secondary) anchors the identity and feels premium
  without being flashy. Light mode is a warm canvas with white cards. Dark mode climbs a warm near-black ladder. Both are
  supported.
- **Typography**: Inter Variable, with weights and features tuned in `main.css`. Uppercase `mono-label` captions mark
  metadata, and `mono-data` tabular numbers carry values.
- **Motion**: Opt-in and purposeful, never gratuitous: hovers land instantly, overlays push and pop on mobile, and
  everything respects reduced motion

### Design Principles

1. **Warm confidence** — The interface should feel like opening a well-organized notebook, not a spreadsheet. Use the
   gold/sand palette to maintain warmth across every surface. Premium feeling without pretension.

2. **Clarity over density** — Vehicle data can get complex (odometer readings, costs, dates, categories). Prioritize
   clear hierarchy, generous spacing, and scannable layouts. Users should find what they need without thinking.

3. **Quick in, quick out** — Most interactions are logging something fast (a refill, a note) or checking a status.
   Optimize for speed of entry and at-a-glance understanding. Minimize steps and friction.

4. **Inclusive versatility** — The app serves car enthusiasts and tractor owners alike. Design should feel universally
   welcoming — never gatekeep through overly "car culture" aesthetics. Vehicle-agnostic visual language.

5. **Delightful details** — Small moments of polish (smooth transitions, satisfying micro-interactions, thoughtful empty
   states) that reward regular use and make service tracking feel good rather than like a chore.

### Accessibility

- **Target**: WCAG 2.1 AA compliance
- **Contrast**: Maintain sufficient contrast ratios across both light and dark themes
- **Keyboard**: Full keyboard navigation support
- **Screen readers**: Proper ARIA labels and semantic HTML
- **Focus states**: Visible, consistent focus indicators using the ring pattern
