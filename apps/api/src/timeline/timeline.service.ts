import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  exclusiveMonthEnd,
  monthsBefore,
  type TimelineFacets,
  TimelineItem,
  TimelineQueryInput,
  TimelineResponse,
} from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { VehicleRepository } from "../vehicles/vehicleRepository";
import { AuthValidationService } from "../utils/authValidation.service";
import { RefillsTransformerService } from "../refill/refills.transformer.service";
import { MaintenanceTransformerService } from "../logs/maintenance/maintenance.transformer.service";
import { TodoFormatterService } from "../todos/todoFormatter.service";
import { UserRepository } from "src/user/user.repository.service";

import { Prisma } from "prisma/generated/client";
import { start } from "node:repl";

type DateRange = { lt?: Date; gte?: Date };

@Injectable()
export class TimelineService {
  constructor(
    private prisma: PrismaService,
    private vehicleRepo: VehicleRepository,
    private authValidation: AuthValidationService,
    private refillTransformer: RefillsTransformerService,
    private maintenanceTransformer: MaintenanceTransformerService,
    private todoTransformer: TodoFormatterService,
    private userRepo: UserRepository,
  ) {}

  async getTimeline(
    session: UserSession,
    query: TimelineQueryInput,
  ): Promise<TimelineResponse> {
    const { vehicleIds, cursor, timeZone } = query;

    const [vehicles, user] = await Promise.all([
      this.resolveVehicles(session, vehicleIds),
      this.userRepo.getUserPreferredUnits(session.user.id),
    ]);

    if (vehicles.length === 0) {
      return EMPTY();
    }

    // Date Upper bound
    let to: Date;
    if (cursor) {
      to = new Date(cursor);
    } else {
      const latest = await this.latestEventDate(vehicles, query);
      if (!latest) return EMPTY();
      to = exclusiveMonthEnd(latest, timeZone);
    }
    // Date lower bound always derived from the upper bound value
    const from = monthsBefore(to, timeZone, cursor ? 1 : 3);

    // Find the previous event outside our current range
    const [items, prev] = await Promise.all([
      this.fetchWindow(vehicles, query, from, to, user),
      this.latestEventDate(vehicles, query, { before: from }),
    ]);

    return {
      items: items,
      nextCursor: prev ? exclusiveMonthEnd(prev, timeZone) : null,
      hasMore: prev !== null,
    };
  }

  async getFacets(
    session: UserSession,
    query: TimelineQueryInput,
  ): Promise<TimelineFacets> {
    const allVehicles = await this.vehicleRepo.findAccessibleVehicleIds(
      session.user.id,
    );
    if (allVehicles.length === 0) return emptyFacets();

    const selected = await this.resolveVehicles(session, query.vehicleIds);
    const base = {
      startDate: query.startDate,
      endDate: query.endDate,
      search: query.search,
    };
    const include = this.typeFilter(query.eventTypes);

    const [refill, maintenance, todo, vRefill, vMaint, vTodo] =
      await Promise.all([
        // byType — vehicles applied, eventTypes is this dimension
        this.prisma.refill.count({ where: this.refillWhere(selected, base) }),
        this.prisma.maintenance.count({
          where: this.maintenanceWhere(selected, base),
        }),
        this.prisma.todo.count({ where: this.todoWhere(selected, base) }),

        // byVehicle — eventTypes applied, vehicles is this dimension
        include.refills
          ? this.prisma.refill.groupBy({
              by: ["vehicleId"],
              where: this.refillWhere(allVehicles, base),
              _count: { _all: true },
            })
          : [],
        include.maintenances
          ? this.prisma.maintenance.groupBy({
              by: ["vehicleId"],
              where: this.maintenanceWhere(allVehicles, base),
              _count: { _all: true },
            })
          : [],
        include.todosCompleted
          ? this.prisma.todo.groupBy({
              by: ["vehicleId"],
              where: this.todoWhere(allVehicles, base),
              _count: { _all: true },
            })
          : [],
      ]);

    const byVehicle: Record<string, number> = Object.fromEntries(
      allVehicles.map((id) => [id, 0]),
    );
    for (const rows of [vRefill, vMaint, vTodo]) {
      for (const row of rows) {
        byVehicle[row.vehicleId] =
          (byVehicle[row.vehicleId] ?? 0) + row._count._all;
      }
    }

    return {
      // "All" is the zero-selection state of the eventTypes dimension, so it
      // ignores eventTypes just like the per-type counts do.
      total: refill + maintenance + todo,
      byType: { refill, maintenance, todo },
      byVehicle,
    };
  }

  // Fetch the events in given 'from / to ' window and return formatted timeline items
  private async fetchWindow(
    vehicles: string[],
    query: TimelineQueryInput,
    from: Date,
    to: Date,
    userPreferences: Pick<
      Prisma.UserModel,
      "volumeUnit" | "consumptionUnitCode_distance" | "consumptionUnitCode_hour"
    >,
  ): Promise<TimelineItem[]> {
    const items: TimelineItem[] = [];

    const shouldInclude = this.typeFilter(query.eventTypes);

    const range: DateRange = { lt: to, gte: from };

    // Fetch refills
    if (shouldInclude.refills) {
      const refills = await this.prisma.refill.findMany({
        where: this.refillWhere(vehicles, query, range),
        include: this.refillTransformer.DB_refill_include(),
        orderBy: { date: "desc" },
      });

      items.push(
        ...refills.map((refill) => ({
          type: "refill" as const,
          timestamp: refill.date,
          data: this.refillTransformer.toClientRefill(refill, userPreferences),
        })),
      );
    }

    // Fetch maintenances
    if (shouldInclude.maintenances) {
      const maintenances = await this.prisma.maintenance.findMany({
        where: this.maintenanceWhere(vehicles, query, range),
        orderBy: { date: "desc" },
        include: this.maintenanceTransformer.DB_ClientMaintenance_include(),
      });

      items.push(
        ...maintenances.map((maintenance) => ({
          type: "maintenance" as const,
          timestamp: maintenance.date,
          data: this.maintenanceTransformer.toClientFormat(maintenance),
        })),
      );
    }

    // Fetch todos (completed)
    if (shouldInclude.todosCompleted) {
      const completedTodos = await this.prisma.todo.findMany({
        where: this.todoWhere(vehicles, query, range),
        orderBy: { completedAt_date: "desc" },
        include: this.todoTransformer.DB_include_baseTodo(),
      });

      items.push(
        ...completedTodos.map((todo) => ({
          type: "todo" as const,
          timestamp: todo.completedAt_date!,
          data: this.todoTransformer.toBaseTodo(todo),
        })),
      );
    }

    // Sort all items by timestamp descending
    items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return items;
  }

  /** One vehicle the caller can reach, or every vehicle they can reach. */
  private async resolveVehicles(
    session: UserSession,
    vehicleIds: string[] | undefined | null,
  ): Promise<string[]> {
    if (vehicleIds && vehicleIds.length > 0) {
      const accessibleVehicles = [];
      for (const vehicleId of vehicleIds) {
        await this.authValidation.hasAccessToVehicle(
          session.user.id,
          vehicleId,
        );
        accessibleVehicles.push(vehicleId);
      }
      return accessibleVehicles;
    }
    return await this.vehicleRepo.findAccessibleVehicleIds(session.user.id);
  }

  private typeFilter(eventTypes: TimelineQueryInput["eventTypes"]) {
    const active = eventTypes?.length ? eventTypes : null;
    return {
      refills: !active || active.includes("refill"),
      maintenances: !active || active.includes("maintenance"),
      todosCompleted: !active || active.includes("todo"),
    };
  }

  private async latestEventDate(
    vehicleIds: string[],
    query: TimelineQueryInput,
    opts?: { before?: Date },
  ) {
    const include = this.typeFilter(query.eventTypes);
    const range: DateRange = opts?.before ? { lt: opts.before } : {};

    const [refill, maintenance, todo] = await Promise.all([
      include.refills
        ? this.prisma.refill.findFirst({
            where: this.refillWhere(vehicleIds, query, range),
            orderBy: { date: "desc" },
            select: { date: true },
          })
        : null,
      include.maintenances
        ? this.prisma.maintenance.findFirst({
            where: this.maintenanceWhere(vehicleIds, query, range),
            orderBy: { date: "desc" },
            select: { date: true },
          })
        : null,
      include.todosCompleted
        ? this.prisma.todo.findFirst({
            where: this.todoWhere(vehicleIds, query, range),
            orderBy: { completedAt_date: "desc" },
            select: { completedAt_date: true },
          })
        : null,
    ]);

    const dates = [refill?.date, maintenance?.date, todo?.completedAt_date]
      .filter((d): d is Date => d != null)
      .map((d) => d.getTime());

    return dates.length ? new Date(Math.max(...dates)) : null;
  }

  /** Postgres case-insensitive contains, or undefined when not searching. */
  private textMatch(search: string | null | undefined) {
    if (!search) return undefined;
    return { contains: search, mode: "insensitive" as const };
  }

  private refillWhere(
    vehicles: string[],
    query: Pick<TimelineQueryInput, "startDate" | "endDate" | "search">,
    range?: DateRange,
  ) {
    const match = this.textMatch(query.search);
    return {
      vehicleId: { in: vehicles },
      date: this.dateWindow(query, range),
      // Notes are the only prose a refill carries.
      ...(match && { notes: match }),
    };
  }

  private maintenanceWhere(
    vehicles: string[],
    query: Pick<TimelineQueryInput, "startDate" | "endDate" | "search">,
    range?: DateRange,
  ) {
    const match = this.textMatch(query.search);
    return {
      vehicleId: { in: vehicles },
      date: this.dateWindow(query, range),
      ...(match && {
        OR: [{ title: match }, { serviceProvider: match }, { notes: match }],
      }),
    };
  }

  private todoWhere(
    vehicles: string[],
    query: Pick<TimelineQueryInput, "startDate" | "endDate" | "search">,
    range?: DateRange,
  ) {
    const match = this.textMatch(query.search);
    return {
      vehicleId: { in: vehicles },
      completedAt_date: { not: null, ...this.dateWindow(query, range) },
      ...(match && { OR: [{ title: match }, { description: match }] }),
    };
  }

  // Takes the possible query date bounds and query range and creates the correct bounds from them
  private dateWindow(
    query: Pick<TimelineQueryInput, "startDate" | "endDate">,
    range?: DateRange,
  ): DateRange {
    // Default to given range
    const window = { lt: range?.lt, gte: range?.gte };

    // Set the higher value as our lower bound
    if (query.startDate) {
      window.gte = new Date(
        Math.max(
          new Date(query.startDate).getTime(),
          range?.gte ? new Date(range.gte).getTime() : -Infinity,
        ),
      );
    }

    // Set the lower value as our higher bound
    if (query.endDate) {
      window.lt = new Date(
        Math.min(
          new Date(query.endDate).getTime(),
          range?.lt ? new Date(range.lt).getTime() : Infinity,
        ),
      );
    }

    return window;
  }
}

const emptyFacets = (): TimelineFacets => ({
  total: 0,
  byType: { refill: 0, maintenance: 0, todo: 0 },
  byVehicle: {},
});
function EMPTY() {
  return {
    items: [],
    nextCursor: null,
    hasMore: false,
  };
}
