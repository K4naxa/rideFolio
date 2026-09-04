import { Injectable } from "@nestjs/common";
import {
  calculateConsumption,
  TimelineMaintenanceItem,
  TimelineRefillItem,
  TimelineTodoItem,
} from "@repo/validation";
import { UnitConversionService } from "../utils/unit-conversion.service";

import { Prisma } from "prisma/generated/client";
import { RefillGetPayload, RefillSelect } from "prisma/generated/models/Refill";
import {
  MaintenanceGetPayload,
  MaintenanceSelect,
} from "prisma/generated/models/Maintenance";
import { TodoGetPayload, TodoSelect } from "prisma/generated/models/Todo";

/** The three preferences that decide which units a row is rendered in. */
export type UserUnits = Pick<
  Prisma.UserModel,
  "volumeUnit" | "consumptionUnitCode_distance" | "consumptionUnitCode_hour"
>;

/**
 * Reads an event as one row of the ledger.
 *
 * Separate from the refill / maintenance / todo transformers rather than reusing
 * them: those build a whole `Refill`, `Maintenance` or `Todo` for a detail view,
 * so their includes drag in the logger with their four image variants and every
 * part with its category and locations — roughly four fifths of what this
 * endpoint used to send, for fields no row renders. A timeline item is a
 * projection of an event, not the event, so it gets its own selects here.
 *
 * Anything added to a select below has to be something TimelineRow prints, the
 * month bands group by, or the client-side filters read.
 */
@Injectable()
export class TimelineTransformerService {
  constructor(private readonly unitConversion: UnitConversionService) {}

  DBSelect_refill() {
    return {
      id: true,
      vehicleId: true,
      date: true,
      costTotal: true,
      // Prose no row prints, carried solely so the client's search matches it.
      notes: true,
      fuelAmount_L: true,
      odometer: true,
      // calculateConsumption's numerator and denominator.
      validUnits: true,
      validFuelVolume: true,
      // Decides which unit the odometer is rendered in.
      vehicle: { select: { odometerType: true } },
    } satisfies RefillSelect;
  }

  DBSelect_maintenance() {
    return {
      id: true,
      vehicleId: true,
      date: true,
      costTotal: true,
      title: true,
      serviceProvider: true,
      notes: true,
      odometer: true,
      vehicle: { select: { odometerType: true } },
      /**
       * Only the grouping key, because only the count is shown — and it has to
       * be the count of *groups*. A part fitted in two locations is two rows
       * here and one part in the dialog, so a `_count` would tell the row a
       * different number than the dialog it opens.
       */
      parts: { select: { groupId: true } },
    } satisfies MaintenanceSelect;
  }

  DBSelect_todo() {
    return {
      id: true,
      vehicleId: true,
      completedAt_date: true,
      title: true,
      description: true,
    } satisfies TodoSelect;
  }

  toRefillItem(refill: DB_TimelineRefill, user: UserUnits): TimelineRefillItem {
    const isVehicleHourly = refill.vehicle.odometerType === "HOUR";

    return {
      type: "refill",
      id: refill.id,
      vehicleId: refill.vehicleId,
      timestamp: refill.date,
      cost: refill.costTotal,
      notes: refill.notes,
      fuelVolume: this.unitConversion.getVolumeDataByType(
        refill.fuelAmount_L,
        user.volumeUnit,
      ),
      odometer: this.unitConversion.getOdometerDataByType(
        refill.odometer,
        refill.vehicle.odometerType,
      ),
      consumption: calculateConsumption(
        refill,
        isVehicleHourly
          ? user.consumptionUnitCode_hour
          : user.consumptionUnitCode_distance,
      ),
    };
  }

  toMaintenanceItem(
    maintenance: DB_TimelineMaintenance,
  ): TimelineMaintenanceItem {
    return {
      type: "maintenance",
      id: maintenance.id,
      vehicleId: maintenance.vehicleId,
      timestamp: maintenance.date,
      cost: maintenance.costTotal,
      title: maintenance.title,
      serviceProvider: maintenance.serviceProvider,
      notes: maintenance.notes,
      odometer: this.unitConversion.getOdometerDataByType(
        maintenance.odometer,
        maintenance.vehicle.odometerType,
      ),
      // One group is one part in the dialog, however many locations it covers.
      partCount: new Set(maintenance.parts.map((part) => part.groupId)).size,
    };
  }

  toTodoItem(todo: DB_TimelineTodo): TimelineTodoItem {
    return {
      type: "todo",
      id: todo.id,
      vehicleId: todo.vehicleId,
      // Non-null because only completed todos are queried: a todo enters the
      // timeline on completion, and that is the instant it is filed under.
      timestamp: todo.completedAt_date!,
      // A task carries no money of its own.
      cost: null,
      title: todo.title,
      description: todo.description,
    };
  }
}

export type DB_TimelineRefill = RefillGetPayload<{
  select: ReturnType<TimelineTransformerService["DBSelect_refill"]>;
}>;

export type DB_TimelineMaintenance = MaintenanceGetPayload<{
  select: ReturnType<TimelineTransformerService["DBSelect_maintenance"]>;
}>;

export type DB_TimelineTodo = TodoGetPayload<{
  select: ReturnType<TimelineTransformerService["DBSelect_todo"]>;
}>;
