# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: vehicle enthusiasts who actively track service, refills, and vehicle history in detail.
Secondary: everyday drivers managing all kinds of vehicles — cars, motorcycles, tractors, lawnmowers, boats, etc. — who want quick logging without complexity.
Users open the app when something happens with a vehicle (refill, service, issue) or to review history.

## Product Purpose

RideFolio is a vehicle logging and statistics tracking app. Users log refills, service, notes, and todo lists for their vehicles, and can form groups to share access to vehicles so multiple people can log against and track the same vehicle.

## Positioning

Job to be done: "Keep my vehicles well-maintained and know exactly what's been done, when, and at what cost." The product is vehicle-agnostic (not car-enthusiast-only) and supports shared/group logging on the same vehicle, which is not assumed by generic single-owner service trackers.

## Operating Context

- Core logged entities: refills, service records (with parts/work items), notes, todos; reminders are planned but not yet implemented.
- Vehicles can be owned solely or shared via groups with access rights.
- Detail views for logged entities are reached from list/timeline views and opened as a modal (desktop) or drawer (mobile) over the background page — see `ResponsiveDetails`.
- Service records currently carry: date, odometer, cost total, service provider, notes, and a list of parts/work items. Each part carries: name, an optional custom name/label, description, category, and applicable locations. Parts are expected to grow to also carry images and attachments; per-part pricing is a known future gap (currently a placeholder in the UI).

## Capabilities and Constraints

- Vue 3 + Vite SPA (PWA), Nuxt UI 4 + Tailwind 4, TanStack Query for server state, Pinia for UI-only state.
- `useModalStore` (Pinia) is a single-slot store — one `{ type, itemId }` open at a time app-wide. A detail dialog that needs to open a _further_ nested detail view (e.g. a service part's own detail) cannot do so through this store without closing its parent; nested drawers/modals need their own local open state layered on top.
- Detail-view UI is mid-migration: some dialogs live under `src/modals/`, newer work lives in `src/features/<feature>/dialogs/`. The design language is being unified across detail views for service, refills, todos, and (future) reminders — a pattern established for one should generalize to the others rather than being bespoke.
- `@repo/validation` is the single source of truth for data shapes shared between API and web; UI must not assume fields the current types don't declare.

## Brand Commitments

- 3 words: Premium, warm, reliable. Voice: confident but not cold, helpful without being patronizing — "a knowledgeable friend who knows cars."
- Visual tone: warm and approachable (references: Notion, Todoist). Explicitly avoids cold corporate SaaS aesthetics and cluttered automotive-app clichés (dark backgrounds, neon gauges).
- Warm gold/sand palette, both light and dark themes supported. Typography: Inter Variable throughout. The small uppercase "mono-label" captions and tabular "mono-data" values use the same face, because `font-mono` is aliased to sans.
- Design principles: warm confidence, clarity over density, quick in/quick out, inclusive versatility (never gatekeeps through car-culture aesthetics), delightful details.

## Evidence on Hand

- A mature, documented component system already exists for detail views: `AppCard`, `AppDetailRow`, `AppMonoLabel`, `AppSectionHeader`, `ResponsiveDetails`, `Image` (with blurhash + hatch-pattern empty/error fallback), and CSS utilities `row-divider` / `row-divider-inset` for separating list rows without nesting cards. Each carries an in-file doc comment stating what it's for and what not to use it for — these are load-bearing conventions, not incidental code.
- `RefillDetailsDialog` (recently refactored, on this branch) and `TodoRow` (tap-to-open-detail on mobile, inline expand on desktop) are the clearest working precedents for the pattern this work should extend to service.
- No real user testimonials, usage metrics, or case studies on hand — none should be fabricated.

## Product Principles

1. Clarity over density — vehicle data (odometer, cost, dates, categories) needs clear hierarchy and generous spacing over a dense spreadsheet feel.
2. Quick in, quick out — most interactions are fast logging or a quick status check; minimize friction and steps.
3. Inclusive versatility — visual language stays vehicle-agnostic across cars, motorcycles, tractors, boats, etc.
4. One coherent detail-view language — patterns built for one entity type (service, refill, todo, reminder) must hold up unmodified for the others as they migrate to it.
5. Delightful details — small polish (transitions, empty states, micro-interactions) rewards regular use without adding visual noise.

## Accessibility & Inclusion

Target: WCAG 2.1 AA. Full keyboard navigation, proper ARIA labeling and semantic HTML, visible consistent focus states (ring pattern). Contrast must hold across both light and dark themes.
