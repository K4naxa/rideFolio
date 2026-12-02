import type { Prisma } from "prisma/generated/client";

type ConsumptionInput = Pick<
  Prisma.RefillModel,
  "id" | "odometer" | "fullRefill" | "skippedRefill" | "fuelAmount_L" | "costTotal"
>;
type ConsumptionValues = Pick<Prisma.RefillModel, "validUnits" | "validFuelVolume" | "validPeriodCost">;

const EMPTY: ConsumptionValues = { validUnits: null, validFuelVolume: null, validPeriodCost: null };

/**
 * Consumption values for every refill of one vehicle. `refills` must be sorted oldest first.
 *
 * A period runs from one full refill to the next. The closing refill stores the distance, all fuel
 * added after the opening refill, and its cost (null if any refill in the period has no cost).
 * A refill marked as missing the one before it breaks the chain: the next full refill gets no
 * values and only opens a new period.
 */
export function computeConsumption(refills: ConsumptionInput[]): Map<string, ConsumptionValues> {
  const values = new Map<string, ConsumptionValues>();
  let anchor: ConsumptionInput | null = null; // last full refill; null after a missed refill
  let fuel = 0;
  let cost: number | null = 0;

  for (const refill of refills) {
    fuel += refill.fuelAmount_L;
    cost = cost === null || refill.costTotal === null ? null : cost + refill.costTotal;

    if (refill.fullRefill && !refill.skippedRefill && anchor) {
      values.set(refill.id, {
        validUnits: refill.odometer - anchor.odometer,
        validFuelVolume: fuel,
        validPeriodCost: cost,
      });
    } else {
      values.set(refill.id, EMPTY);
    }

    if (refill.fullRefill) {
      anchor = refill;
      fuel = 0;
      cost = 0;
    } else if (refill.skippedRefill) {
      anchor = null;
    }
  }

  return values;
}

/*
  Consumption values are derived data, so instead of working out which neighbours a write affects,
  every refill write recomputes the whole vehicle from its refill list. Call it after the write, in
  the same transaction.
*/
export async function rebuildConsumption(tx: Prisma.TransactionClient, vehicleId: string): Promise<void> {
  /*
    Locks this vehicle's row until the transaction ends; it reads nothing we use. Without it, two refill
    writes for the same vehicle running at once (two group members saving together) would each load the
    list before the other commits, and the last to save would overwrite values that miss the other refill.
    With it, the second transaction waits here until the first commits. Postgres runs each statement with a
    fresh snapshot (READ COMMITTED, its default), so the findMany below then sees the first refill too.
    NO KEY UPDATE, not UPDATE: inserting a refill already holds a KEY SHARE lock on this row for the
    foreign key, and FOR UPDATE conflicts with KEY SHARE, so two concurrent creates would deadlock.
  */
  await tx.$queryRaw`SELECT 1 FROM "Vehicle" WHERE id = ${vehicleId} FOR NO KEY UPDATE`;

  // Validation keeps odometer order equal to datetime order, and no two refills share a datetime
  const refills = await tx.refill.findMany({
    where: { vehicleId },
    orderBy: { date: "asc" },
    select: {
      id: true,
      odometer: true,
      fullRefill: true,
      skippedRefill: true,
      fuelAmount_L: true,
      costTotal: true,
      validUnits: true,
      validFuelVolume: true,
      validPeriodCost: true,
    },
  });

  const computed = computeConsumption(refills);

  for (const refill of refills) {
    const updated = computed.get(refill.id) ?? EMPTY;
    const changed =
      updated.validUnits !== refill.validUnits ||
      updated.validFuelVolume !== refill.validFuelVolume ||
      updated.validPeriodCost !== refill.validPeriodCost;

    if (changed) await tx.refill.update({ where: { id: refill.id }, data: updated });
  }
}
