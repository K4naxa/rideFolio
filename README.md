# RideFolio

A logbook for every vehicle you own. Log refills and services, keep notes and todo lists, and see what each vehicle costs you over time. Vehicles can be shared with a group, so a household or a club can keep one history together.

**Live:** [ridefolio.app](https://ridefolio.app)

<!-- TODO: add 2–3 screenshots (dashboard, vehicle overview, refill form on mobile) -->
<!-- ![Dashboard](docs/screenshots/dashboard.png) -->

RideFolio works for any vehicle: cars, motorcycles, boats, tractors, even lawnmowers. It installs as a PWA and works the same on phone and desktop.

## Features

- **Refills** with fuel consumption calculated across partial and missed fill-ups
- **Service records** with categories, parts, costs and photo attachments
- **Notes and todo lists** for each vehicle
- **Timeline** of everything that happened to a vehicle, month by month
- **Groups** that share vehicles, so every member can add logs
- **Charts** for running costs and fuel consumption on each vehicle's overview
- **Redeem codes** that unlock extra vehicles or storage
- **Admin panel** for managing users and reading feedback

## Tech stack

| Layer    | Tools                                                                         |
| -------- | ----------------------------------------------------------------------------- |
| Frontend | Vue 3, Vite, Nuxt UI 4, Tailwind CSS 4, TanStack Query, Pinia, PWA            |
| Backend  | NestJS 11, Prisma 7, PostgreSQL, Redis, BullMQ, Better Auth                   |
| Shared   | Zod schemas and types in a workspace package used by both apps                |
| Storage  | S3-compatible object storage, image processing with sharp and blurhash        |
| Tooling  | pnpm workspaces, Turborepo, TypeScript, oxlint, ESLint, Prettier              |
| Testing  | Jest (API), Vitest in Node and in a real browser (web), Playwright (e2e)      |
| Ops      | Docker, GitHub Actions CI, images published to GHCR, Traefik in production    |

## How it's built

A pnpm + Turborepo monorepo:

```
apps/
  api/          NestJS REST API
  web/          Vue 3 single-page app
packages/
  validation/   Zod schemas and shared types: the contract between api and web
  *-config/     shared ESLint, oxlint, Prettier and TypeScript configs
```

Some decisions worth a closer look:

**One schema for both sides.** Every request body and response type is defined once with Zod in [`packages/validation`](packages/validation/src). The API validates input with these schemas, and the web forms validate against the same ones, so a field's rules can't drift between client and server.

**Authorization lives in the query.** Access is scoped by data, not by role. [`VehicleAccessPrisma`](apps/api/src/auth/vehicle-access.prisma.ts) builds the Prisma `where` clause for "vehicles this user owns or reaches through a group", and every vehicle-scoped query goes through it. A missing record and a forbidden one return the same error, so the API never reveals whether something exists.

**Consumption across messy data.** People forget to log refills or don't fill the tank all the way. [`refill-consumption.ts`](apps/api/src/refill/refill-consumption.ts) measures consumption from one full tank to the next, adds up the partial refills in between, and starts a new period when a refill is marked as missed, instead of reporting a wrong number.

**Media off the request path.** Uploads create a file record right away. A BullMQ worker then resizes the image with sharp and generates a blurhash placeholder, and a scheduled job cleans up orphaned objects in storage.

**Dates are UTC instants.** Timeline windows and monthly groupings are calculated in the user's time zone on the server. The reasoning is recorded in [ADR 0001](docs/adr/0001-datetime-storage-model.md).

**Plans and fair-use limits.** Storage and vehicle limits come from the user's plan plus any campaign grants on top of it. Separate per-table caps protect the database. Both are enforced on the server, and the client turns their errors into toasts in one central place.

## Testing

| Suite          | Runner                                    | Covers                                                |
| -------------- | ----------------------------------------- | ----------------------------------------------------- |
| API unit       | Jest                                      | services and domain logic                             |
| Web unit       | Vitest (Node)                             | composables and pure functions                        |
| Web component  | Vitest browser mode (Chromium)            | components rendered in a real browser                 |
| End-to-end     | Playwright                                | full flows against a disposable Docker stack          |

The e2e suite starts its own Postgres, Redis, object storage and mail inbox, runs migrations and seeds the database, then exercises flows like registration, password reset and refill CRUD by reading real emails from the test inbox. CI runs lint, build, unit, component and e2e tests on every pull request.

## Running locally

Requirements: Node 18+, pnpm, Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose up -d                       # Postgres, Redis, object storage, Mailpit
pnpm --filter api exec prisma migrate deploy
pnpm --filter api seed                     # reference data
pnpm --filter api seed:dev-user            # optional: a demo account with a year of history
pnpm dev                                   # API on :3001, web on :5173
```

Mail sent in development shows up in Mailpit at http://localhost:8025.

```bash
pnpm test           # unit and component tests
pnpm test:e2e       # Playwright end-to-end
pnpm lint
pnpm check-types
```

## License

The source is published so people can read it. All rights reserved: please don't reuse or redistribute it without permission.
