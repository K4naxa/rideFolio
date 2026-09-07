/**
 * Development fixture seeder.
 *
 * Creates one user (via Better Auth, so the credentials really work), the
 * requested number of vehicles, and roughly a year of activity per vehicle:
 * refills with coherent odometer/consumption data, maintenance logs with
 * parts, notes and todos.
 *
 *   pnpm seed:dev-user
 *   pnpm seed:dev-admin
 *   pnpm seed:dev-user --yes --email dev@example.com --vehicles 4 --seed 42
 *
 * This is deliberately NOT wired into `prisma db seed` — that hook is reserved
 * for reference data and is re-run automatically by `prisma migrate reset`.
 */
import "reflect-metadata";
import "dotenv/config";

import { createAuth } from "src/auth/auth";
import type { EmailService } from "src/email/email.service";
import { PrismaService } from "src/prisma/prisma.service";
import { RefillsConsumptionService } from "src/refill/refills.consumption.service";
import { RefillsRepository } from "src/refill/refills.repository.service";
import type { Prisma } from "prisma/generated/client";

import { planVehicle, type CataloguePart } from "./activity";
import {
  createPrompter,
  isEmail,
  isNonEmpty,
  isPositiveInt,
  minLength,
  parseArgs,
} from "./cli";
import { VEHICLE_PRESETS } from "./content";
import { Rng } from "./random";

/** Swallows outbound mail so seeding never depends on SMTP being up. */
const silentEmailService = {
  sendEmailVerification: async () => {},
  sendPasswordResetEmail: async () => {},
  sendOtpVerificationEmail: async () => {},
  onModuleDestroy: () => {},
} as unknown as EmailService;

const ROLE_DEFAULTS = {
  admin: { name: "Dev Admin", email: "admin@ridefolio.test" },
  user: { name: "Dev User", email: "user@ridefolio.test" },
} as const;

type RoleKey = keyof typeof ROLE_DEFAULTS;

function asString(value: string | boolean | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (process.env.NODE_ENV === "production" && args.force !== true) {
    throw new Error(
      "Refusing to run against NODE_ENV=production. Pass --force if you really mean it.",
    );
  }

  const role = (asString(args.role) ?? "user") as RoleKey;
  if (!(role in ROLE_DEFAULTS)) {
    throw new Error(`Unknown --role "${role}". Expected "admin" or "user".`);
  }
  const defaults = ROLE_DEFAULTS[role];

  const interactive = Boolean(process.stdin.isTTY) && args.yes !== true;
  const prompter = createPrompter(interactive);

  console.log(`\n🧪 RideFolio dev seeder — creating a "${role}" account\n`);

  let name: string;
  let email: string;
  let password: string;
  let vehicleCount: number;

  try {
    name = await prompter.ask({
      label: "Name",
      provided: asString(args.name),
      fallback: defaults.name,
      validate: isNonEmpty,
    });
    email = (
      await prompter.ask({
        label: "Email",
        provided: asString(args.email),
        fallback: defaults.email,
        validate: isEmail,
      })
    ).toLowerCase();
    password = await prompter.ask({
      label: "Password",
      provided: asString(args.password),
      fallback: "devpassword123",
      validate: minLength(8),
    });
    vehicleCount = Number(
      await prompter.ask({
        label: "How many vehicles",
        provided: asString(args.vehicles),
        fallback: "3",
        validate: isPositiveInt(25),
      }),
    );
  } finally {
    prompter.close();
  }

  const months = Number(asString(args.months) ?? 12);
  const seed = Number(asString(args.seed) ?? Date.now() % 2 ** 31);
  const rng = new Rng(seed);
  const now = new Date();

  const prisma = new PrismaService();
  const consumptionService = new RefillsConsumptionService(
    new RefillsRepository(prisma),
  );

  try {
    await prisma.$connect();

    // Better Auth's user-create hook assigns the FREE plan, which only exists
    // once the reference seed has run.
    const freePlan = await prisma.subscriptionPlan.findUnique({
      where: { code: "FREE" },
    });
    if (!freePlan) {
      throw new Error(
        'No "FREE" subscription plan found. Run `pnpm --filter api exec prisma db seed` first.',
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (args.reset !== true) {
        throw new Error(
          `A user with ${email} already exists. Re-run with --reset to replace it.`,
        );
      }
      console.log(`♻️  Removing existing user ${email}...`);
      await prisma.user.delete({ where: { email } });
    }

    const vehicleTypes = await prisma.vehicleType.findMany({
      where: { isActive: true },
      select: { code: true },
    });
    const availableTypes = new Set(vehicleTypes.map((type) => type.code));
    const presets = VEHICLE_PRESETS.filter((preset) =>
      availableTypes.has(preset.typeCode),
    );
    if (presets.length === 0) {
      throw new Error(
        "No vehicle types found. Run the reference seed before this one.",
      );
    }

    // ---------------------------------------------------------------- user
    console.log(`\n👤 Creating user ${email}...`);
    const auth = createAuth(silentEmailService);
    await auth.api.signUpEmail({ body: { email, password, name } });

    const user = await prisma.user.update({
      where: { email },
      data: {
        // Skip the verification/onboarding gates so the account is usable the
        // moment the seeder finishes.
        emailVerified: true,
        onboardingCompleted: true,
        role,
      },
      select: { id: true },
    });
    console.log(`   ✅ ${email} / ${password} (role: ${role})`);

    // ------------------------------------------------------------- vehicles
    const partCache = new Map<string, CataloguePart[]>();

    async function partsForType(typeCode: string): Promise<CataloguePart[]> {
      const cached = partCache.get(typeCode);
      if (cached) return cached;

      const parts = await prisma.vehiclePart.findMany({
        where: { isActive: true, vehicleTypes: { some: { code: typeCode } } },
        select: {
          id: true,
          category: { select: { code: true } },
          // Only locations that exist on this vehicle type, so a car part
          // never lands on a boat's port/starboard location.
          validLocations: {
            where: { vehicleType: { code: typeCode } },
            select: { id: true },
          },
        },
      });

      const catalogue = parts.map((part) => ({
        id: part.id,
        categoryCode: part.category.code,
        locationIds: part.validLocations.map((location) => location.id),
      }));
      partCache.set(typeCode, catalogue);
      return catalogue;
    }

    const totals = { refills: 0, maintenances: 0, notes: 0, todos: 0 };

    for (let index = 0; index < vehicleCount; index++) {
      const preset = rng.pick(presets);
      const parts = await partsForType(preset.typeCode);
      const plan = planVehicle(rng, preset, parts, months, now);

      console.log(
        `\n🚗 ${index + 1}/${vehicleCount} ${plan.name} (${plan.licensePlate})`,
      );

      await prisma.$transaction(
        async (tx) => {
          const vehicle = await tx.vehicle.create({
            data: {
              name: plan.name,
              ownerId: user.id,
              type: plan.typeCode,
              fuelType: plan.fuelType,
              odometerType: plan.odometerType,
              make: plan.make,
              model: plan.model,
              year: plan.year,
              vin: plan.vin,
              licensePlate: plan.licensePlate,
              initialOdometer: plan.initialOdometer,
              odometer: plan.odometer,
              lastRefillOdometer: plan.lastRefillOdometer,
              createdAt: plan.createdAt,
            },
            select: { id: true },
          });

          await tx.refill.createMany({
            data: plan.refills.map((refill) => ({
              vehicleId: vehicle.id,
              userId: user.id,
              date: refill.date,
              odometer: refill.odometer,
              fullRefill: refill.fullRefill,
              skippedRefill: refill.skippedRefill,
              fuelAmount_L: refill.fuelAmount_L,
              pricePerUnit: refill.pricePerUnit,
              costTotal: refill.costTotal,
              notes: refill.notes,
              createdAt: refill.date,
            })),
          });

          for (const maintenance of plan.maintenances) {
            await tx.maintenance.create({
              data: {
                vehicleId: vehicle.id,
                userId: user.id,
                date: maintenance.date,
                odometer: maintenance.odometer,
                costTotal: maintenance.costTotal,
                serviceProvider: maintenance.serviceProvider,
                title: maintenance.title,
                notes: maintenance.notes,
                createdAt: maintenance.date,
                parts: { createMany: { data: maintenance.parts } },
              },
              select: { id: true },
            });
          }

          await tx.note.createMany({
            data: plan.notes.map((note) => ({
              vehicleId: vehicle.id,
              createdById: user.id,
              title: note.title,
              content: note.content,
              pinned: note.pinned,
              createdAt: note.createdAt,
            })),
          });

          await tx.todo.createMany({
            data: plan.todos.map((todo) => ({
              vehicleId: vehicle.id,
              createdById: user.id,
              completedById: todo.isCompleted ? user.id : null,
              title: todo.title,
              description: todo.description,
              isCompleted: todo.isCompleted,
              dueDate: todo.dueDate,
              dueOdometer: todo.dueOdometer,
              completedAt_date: todo.completedAt_date,
              completedAt_odometer: todo.completedAt_odometer,
              createdAt: todo.createdAt,
            })),
          });

          await backfillConsumption(tx, vehicle.id);
        },
        { timeout: 120_000, maxWait: 20_000 },
      );

      totals.refills += plan.refills.length;
      totals.maintenances += plan.maintenances.length;
      totals.notes += plan.notes.length;
      totals.todos += plan.todos.length;

      console.log(
        `   ⛽ ${plan.refills.length} refills · 🔧 ${plan.maintenances.length} maintenances · ` +
          `📝 ${plan.notes.length} notes · ✅ ${plan.todos.length} todos`,
      );
    }

    console.log(
      [
        "\n🎉 Done.",
        `   Sign in with ${email} / ${password}`,
        `   ${vehicleCount} vehicles · ${totals.refills} refills · ${totals.maintenances} maintenances · ${totals.notes} notes · ${totals.todos} todos`,
        `   Reproduce this exact data with --seed ${seed}\n`,
      ].join("\n"),
    );
  } finally {
    await prisma.$disconnect();
  }

  /**
   * Runs the app's own consumption logic over the inserted refills in
   * chronological order, so validUnits/validFuelVolume/validPeriodCost match
   * what the API would have written had a user logged each refill by hand.
   */
  async function backfillConsumption(
    tx: Prisma.TransactionClient,
    vehicleId: string,
  ): Promise<void> {
    const refills = await tx.refill.findMany({
      where: { vehicleId },
      orderBy: { date: "asc" },
    });

    for (const refill of refills) {
      const consumption = await consumptionService.calculateRefillConsumption(
        refill,
        refill.odometer,
        refill.fuelAmount_L,
        tx,
      );
      if (consumption.validUnits === null) continue;

      await tx.refill.update({
        where: { id: refill.id },
        data: consumption,
      });
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("\n❌ Dev seeding failed:\n", error);
    process.exit(1);
  });
