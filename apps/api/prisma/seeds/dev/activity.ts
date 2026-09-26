import { normalizePartName } from "@repo/validation";
import type { MatchSource, PartCategory, PartPosition } from "prisma/generated/client";

import { addDays, atHour, Rng, round } from "./random";
import {
  FUEL_BASE_PRICE,
  GENERIC_TITLES,
  MAINTENANCE_NOTES,
  MAINTENANCE_TITLES,
  NOTE_TEMPLATES,
  REFILL_NOTES,
  SERVICE_PROVIDERS,
  TODO_TEMPLATES,
  type VehiclePreset,
} from "./content";

/** A canonical part from the reference catalogue, narrowed to one vehicle type. */
export type CataloguePart = {
  id: string;
  name: string;
  category: PartCategory;
  positional: boolean;
};

export type PlannedRefill = {
  date: Date;
  odometer: number;
  fullRefill: boolean;
  skippedRefill: boolean;
  fuelAmount_L: number;
  pricePerUnit: number | null;
  costTotal: number | null;
  notes: string | null;
};

export type PlannedServiceItem = {
  rawPartName: string;
  normalizedPartName: string;
  canonicalPartId: string | null;
  matchSource: MatchSource;
  positions: PartPosition[];
  cost: number | null;
};

export type PlannedServiceRecord = {
  date: Date;
  odometer: number;
  costTotal: number;
  serviceProvider: string;
  title: string;
  notes: string | null;
  items: PlannedServiceItem[];
};

export type PlannedNote = {
  title: string;
  content: string;
  pinned: boolean;
  createdAt: Date;
};

export type PlannedTodo = {
  title: string;
  description: string;
  isCompleted: boolean;
  dueDate: Date | null;
  dueOdometer: number | null;
  completedAt_date: Date | null;
  completedAt_odometer: number | null;
  createdAt: Date;
};

export type PlannedVehicle = {
  name: string;
  make: string;
  model: string;
  year: number;
  vin: string;
  licensePlate: string;
  typeCode: string;
  fuelType: VehiclePreset["fuelType"];
  odometerType: VehiclePreset["odometerType"];
  initialOdometer: number;
  odometer: number;
  lastRefillOdometer: number | null;
  createdAt: Date;
  refills: PlannedRefill[];
  serviceRecords: PlannedServiceRecord[];
  notes: PlannedNote[];
  todos: PlannedTodo[];
};

const VIN_ALPHABET = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";
const PLATE_LETTERS = "ABCDEFGHIJKLMNOPRSTUVXYZ";

function makeVin(rng: Rng): string {
  return Array.from({ length: 17 }, () => rng.pick([...VIN_ALPHABET])).join("");
}

function makePlate(rng: Rng): string {
  const letters = Array.from({ length: 3 }, () => rng.pick([...PLATE_LETTERS])).join("");
  return `${letters}-${rng.int(100, 999)}`;
}

/**
 * Builds an odometer lookup over the generated refill points. Service,
 * todos and notes read their odometer from here so every log on a vehicle
 * shares one coherent, monotonically increasing timeline.
 */
function odometerReader(refills: PlannedRefill[], startOdometer: number, startDate: Date, unitsPerDay: number) {
  const first = refills[0];
  const last = refills[refills.length - 1];

  return (date: Date): number => {
    if (!first || !last || date <= first.date) {
      const days = (date.getTime() - startDate.getTime()) / 86_400_000;
      return Math.max(startOdometer, startOdometer + days * unitsPerDay);
    }

    if (date >= last.date) {
      const days = (date.getTime() - last.date.getTime()) / 86_400_000;
      return last.odometer + days * unitsPerDay;
    }

    for (let i = 1; i < refills.length; i++) {
      const before = refills[i - 1];
      const after = refills[i];
      if (!before || !after || date > after.date) continue;

      const span = after.date.getTime() - before.date.getTime();
      const ratio = span === 0 ? 0 : (date.getTime() - before.date.getTime()) / span;
      return before.odometer + (after.odometer - before.odometer) * ratio;
    }

    return last.odometer;
  };
}

function planRefills(
  rng: Rng,
  preset: VehiclePreset,
  startOdometer: number,
  unitsPerDay: number,
  startDate: Date,
  endDate: Date,
): PlannedRefill[] {
  const refills: PlannedRefill[] = [];
  const basePrice = FUEL_BASE_PRICE[preset.fuelType];
  const pricePhase = rng.float(0, Math.PI * 2);
  const totalSpan = endDate.getTime() - startDate.getTime();

  let odometer = startOdometer;
  let cursor = addDays(startDate, rng.int(0, 6));
  // Fuel burned but not yet paid for, so partial fills stay physically honest:
  // whatever a partial fill leaves behind is bought at the next stop.
  let debt = 0;

  while (cursor <= endDate) {
    const days = rng.int(...preset.refillIntervalDays);
    const distance = unitsPerDay * days * rng.float(0.7, 1.3);
    odometer += distance;
    debt += distance * preset.litersPerUnit * rng.float(0.88, 1.12);

    // A skipped refill means the user knows a previous fill went unlogged, so
    // the app must not derive consumption from it. Keep it rare but present.
    const skippedRefill = refills.length > 2 && rng.bool(0.04);
    const fullRefill = skippedRefill ? true : rng.bool(0.85);

    let fuelAmount = fullRefill ? debt : debt * rng.float(0.35, 0.7);
    fuelAmount = Math.min(fuelAmount, preset.tankLiters);
    debt -= fuelAmount;

    const progress = (cursor.getTime() - startDate.getTime()) / totalSpan;
    const seasonal = 1 + 0.09 * Math.sin(progress * Math.PI * 2 + pricePhase);
    const pricePerUnit = round(basePrice * seasonal * rng.float(0.97, 1.03), 3);

    // Cost is optional in the schema; leave a few unpriced so the "incomplete
    // period cost" path in the consumption service actually gets exercised.
    const priced = !rng.bool(0.05);

    refills.push({
      date: atHour(cursor, rng),
      odometer: round(odometer, 1),
      fullRefill,
      skippedRefill,
      fuelAmount_L: round(fuelAmount, 2),
      pricePerUnit: priced ? pricePerUnit : null,
      costTotal: priced ? round(fuelAmount * pricePerUnit, 2) : null,
      notes: rng.bool(0.15) ? rng.pick(REFILL_NOTES) : null,
    });

    cursor = addDays(cursor, days);
  }

  return refills;
}

function planServiceRecords(
  rng: Rng,
  parts: CataloguePart[],
  allowedPositions: PartPosition[],
  odometerAt: (date: Date) => number,
  startDate: Date,
  endDate: Date,
): PlannedServiceRecord[] {
  const count = rng.int(3, 6);
  const spanDays = (endDate.getTime() - startDate.getTime()) / 86_400_000;
  const records: PlannedServiceRecord[] = [];

  for (let i = 0; i < count; i++) {
    // One event per evenly sized slot, jittered inside it, so services are
    // spread across the year instead of clustering.
    const slotStart = (spanDays / count) * i;
    const date = atHour(addDays(startDate, Math.floor(slotStart + rng.float(1, spanDays / count))), rng);
    if (date > endDate) continue;

    // Draw every part of one service from a single category, so the items on
    // the record read like one job rather than an unrelated grab bag.
    const categories = [...new Set(parts.map((part) => part.category))];
    const category = categories.length > 0 ? rng.pick(categories) : "OTHER";
    const chosen = rng.sample(
      parts.filter((part) => part.category === category),
      rng.int(1, 3),
    );

    const items: PlannedServiceItem[] = chosen.map((part) => ({
      rawPartName: part.name,
      normalizedPartName: normalizePartName(part.name),
      canonicalPartId: part.id,
      matchSource: "MATCHED",
      positions: part.positional && allowedPositions.length > 0 ? rng.sample(allowedPositions, rng.int(1, 2)) : [],
      cost: round(rng.float(15, 180), 2),
    }));

    const laborCost = round(rng.float(20, 120), 2);
    const titles = MAINTENANCE_TITLES[category] ?? GENERIC_TITLES;
    const notes = rng.pick(MAINTENANCE_NOTES);

    records.push({
      date,
      odometer: round(odometerAt(date), 1),
      costTotal: round(
        items.reduce((sum, item) => sum + (item.cost ?? 0), laborCost),
        2,
      ),
      serviceProvider: rng.pick(SERVICE_PROVIDERS),
      title: rng.pick(titles),
      notes: notes === "" ? null : notes,
      items,
    });
  }

  return records.sort((a, b) => a.date.getTime() - b.date.getTime());
}

function planNotes(rng: Rng, startDate: Date, endDate: Date): PlannedNote[] {
  const spanDays = (endDate.getTime() - startDate.getTime()) / 86_400_000;
  return rng.sample(NOTE_TEMPLATES, rng.int(2, 6)).map((template) => ({
    title: template.title,
    content: template.content,
    pinned: rng.bool(0.2),
    createdAt: atHour(addDays(startDate, rng.int(0, Math.floor(spanDays))), rng),
  }));
}

function planTodos(
  rng: Rng,
  odometerAt: (date: Date) => number,
  finalOdometer: number,
  startDate: Date,
  endDate: Date,
): PlannedTodo[] {
  const spanDays = (endDate.getTime() - startDate.getTime()) / 86_400_000;

  return rng.sample(TODO_TEMPLATES, rng.int(2, 5)).map((template) => {
    const createdAt = atHour(addDays(startDate, rng.int(0, Math.floor(spanDays))), rng);
    const isCompleted = rng.bool(0.45);

    if (isCompleted) {
      const completedDays = rng.int(1, 60);
      const completedAt = atHour(addDays(createdAt, completedDays), rng);
      const clamped = completedAt > endDate ? endDate : completedAt;
      return {
        title: template.title,
        description: template.description,
        isCompleted: true,
        dueDate: null,
        dueOdometer: null,
        completedAt_date: clamped,
        completedAt_odometer: round(odometerAt(clamped), 1),
        createdAt,
      };
    }

    // Open todos are due either by date or by odometer, never both, matching
    // how the app asks for one reminder trigger at a time.
    const byOdometer = rng.bool(0.4);
    return {
      title: template.title,
      description: template.description,
      isCompleted: false,
      dueDate: byOdometer ? null : addDays(endDate, rng.int(7, 120)),
      dueOdometer: byOdometer ? round(finalOdometer + rng.float(300, 6000), 0) : null,
      completedAt_date: null,
      completedAt_odometer: null,
      createdAt,
    };
  });
}

export function planVehicle(
  rng: Rng,
  preset: VehiclePreset,
  parts: CataloguePart[],
  allowedPositions: PartPosition[],
  months: number,
  now: Date,
): PlannedVehicle {
  const startDate = addDays(now, -Math.round(months * 30.44));
  const startOdometer = round(rng.float(...preset.startOdometerRange), 0);
  const unitsPerDay = rng.float(...preset.unitsPerYearRange) / 365;

  const refills = planRefills(rng, preset, startOdometer, unitsPerDay, startDate, now);
  const odometerAt = odometerReader(refills, startOdometer, startDate, unitsPerDay);

  const lastRefill = refills[refills.length - 1] ?? null;
  const serviceRecords = planServiceRecords(rng, parts, allowedPositions, odometerAt, startDate, now);
  const finalOdometer = Math.max(
    startOdometer,
    lastRefill?.odometer ?? 0,
    ...serviceRecords.map((record) => record.odometer),
  );

  return {
    name: `${preset.make} ${preset.model}`,
    make: preset.make,
    model: preset.model,
    year: rng.int(...preset.yearRange),
    vin: makeVin(rng),
    licensePlate: makePlate(rng),
    typeCode: preset.typeCode,
    fuelType: preset.fuelType,
    odometerType: preset.odometerType,
    initialOdometer: startOdometer,
    odometer: round(finalOdometer, 1),
    lastRefillOdometer: lastRefill?.odometer ?? null,
    // Backdating creation keeps the vehicle older than its oldest log.
    createdAt: addDays(startDate, -rng.int(1, 30)),
    refills,
    serviceRecords,
    notes: planNotes(rng, startDate, now),
    todos: planTodos(rng, odometerAt, finalOdometer, startDate, now),
  };
}
