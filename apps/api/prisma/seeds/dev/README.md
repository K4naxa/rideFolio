# Dev fixture seeds

Reference data (vehicle types, parts, categories, plans, campaigns) lives in
`prisma/seeds/*` and is wired into Prisma's single seed hook:

```bash
pnpm --filter api seed          # runs prisma db seed -> prisma/seed.ts
```

Prisma only supports **one** seed command, and `prisma migrate reset` re-runs it
automatically, so the dev fixtures below are deliberately kept out of that hook
and run as plain `tsx` scripts instead.

## Creating a dev account with data

```bash
pnpm --filter api seed:dev-user     # regular account
pnpm --filter api seed:dev-admin    # role: admin
```

Both prompt for name, email, password and vehicle count, then generate a year of
history per vehicle: refills with coherent odometer and consumption values,
service records with items, notes and todos.

Requires the reference seed to have run first — Better Auth's user-create hook
assigns the `FREE` subscription plan.

## Feedback reports

```bash
pnpm --filter api seed:dev-feedback
```

Fills the admin feedback triage view: 14 reports in every status, from reporter
accounts on `@feedback.ridefolio.test`, with real attachments (PNG screenshots, PDFs, a
text log) uploaded through `FilesService` and their image variants processed. Each run
replaces the previous reporters, their reports and files. Needs Postgres and the S3
bucket (Garage) up; images are processed inline, so Redis and the API need not run.

## Flags

Any prompt can be skipped by passing its value up front. `--yes` disables
prompting entirely (also implied when there is no TTY).

| Flag         | Default                                        | Purpose                                       |
| ------------ | ---------------------------------------------- | --------------------------------------------- |
| `--name`     | `Dev User` / `Dev Admin`                       | Display name                                  |
| `--email`    | `user@ridefolio.test` / `admin@ridefolio.test` | Login email                                   |
| `--password` | `devpassword123`                               | Login password (min 8 chars)                  |
| `--vehicles` | `3`                                            | How many vehicles to generate                 |
| `--months`   | `12`                                           | How much history to generate                  |
| `--seed`     | random                                         | PRNG seed — same seed, same data              |
| `--reset`    | off                                            | Delete an existing user with that email first |
| `--yes`      | off                                            | Never prompt, use flags and defaults          |
| `--force`    | off                                            | Allow running with `NODE_ENV=production`      |

```bash
pnpm --filter api seed:dev-user --yes --email me@example.com --vehicles 5 --seed 42 --reset
```

The seeder prints the seed it used, so any generated dataset can be reproduced
exactly when chasing a bug.

## What gets generated

- **Account** — created through `auth.api.signUpEmail`, so the password hash is
  whatever Better Auth is configured to produce and the credentials really work.
  Email verification and onboarding are then marked complete so the account is
  immediately usable. Outbound mail is stubbed out, so SMTP need not be running.
- **Vehicles** — drawn from presets in `content.ts` covering cars, motorcycles,
  a boat and hour-metered machines (tractor, mower).
- **Refills** — every 1–4 weeks depending on the vehicle. Fuel volume is derived
  from distance travelled and carries a running "debt" across partial fills, so
  the consumption the app calculates lands in a realistic range. Prices drift
  seasonally. A few refills are partial, skipped or unpriced to exercise the
  null paths in the consumption calculation.
- **Consumption** — `validUnits` / `validFuelVolume` / `validPeriodCost` are
  backfilled by calling `rebuildConsumption`, the same code the API uses,
  rather than being computed a second way here.
- **Service records** — 3–6 per year, all items of one service drawn from a
  single part category so the title matches the items. Odometer readings are
  interpolated from the refill timeline.
- **Notes and todos** — a handful per vehicle, mixing pinned/unpinned and
  completed/open, with due dates or due odometers.

## Files

| File                   | Role                                               |
| ---------------------- | -------------------------------------------------- |
| `seed-dev-user.ts`     | Entry point: prompts, auth signup, DB writes       |
| `seed-dev-feedback.ts` | Feedback reports with attachments for admin triage |
| `activity.ts`          | Pure generation of the per-vehicle timeline        |
| `content.ts`           | Vehicle presets and text pools                     |
| `cli.ts`               | Argument parsing and prompting                     |
| `random.ts`            | Seeded PRNG and date helpers                       |
