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

Uploads go `MediaAsset` (logical) → `MediaFile` (per-variant rows). Images are processed off-request in a BullMQ queue (`media/image/image-processing.processor.ts`, sharp + blurhash), so a file row exists in a `PENDING` state before its variants do. `FileAccessService.hasAccess` derives access from the asset's `parentType`/`parentId` through the same vehicle-access rules, cached in Redis for 5 minutes. `S3CleanupService` runs on `@nestjs/schedule` to reap orphans.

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

Nuxt UI 4 with a large per-component theme override block in `apps/web/vite.config.ts` — button/input/card/drawer/modal defaults and slot classes are configured **there**, not per component. Prefer adjusting that theme over adding one-off classes. Semantic colors are aliased to custom palettes (`primary: amber`, `success: sage`, `warning: olive`, `error: clay`, `info: ash`); the raw scales are `@theme static` tokens in `src/assets/main.css`. Use semantic classes (`text-muted`, `bg-elevated`, `border-default`) rather than raw palette steps. Icons are `i-lucide-*`, collected in `src/assets/AppIcons.ts`.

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
- **Theme**: Warm gold/sand palette anchors the identity — feels premium without being flashy. Both light and dark modes
  supported.
- **Typography**: Roboto — clean, readable, neutral enough to not compete with content
- **Motion**: Purposeful animations that feel smooth and natural, never gratuitous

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
