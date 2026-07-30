import { Injectable } from "@nestjs/common";
import { Todo } from "@repo/validation";
import type { Prisma } from "prisma/generated/client";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import {
  TodoGetPayload,
  TodoInclude,
} from "../../prisma/generated/models/Todo";

@Injectable()
export class TodoFormatterService {
  constructor(
    private readonly unitConversion: UnitConversionService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  DB_include_baseTodo() {
    return {
      createdBy: {
        select: {
          id: true,
          name: true,
          ...this.fileTransformer.DBSelect_UserImage(),
        },
      },
      vehicle: {
        select: {
          odometerType: true,
          odometer: true,
        },
      },
      completedBy: {
        select: {
          id: true,
          name: true,
          ...this.fileTransformer.DBSelect_UserImage(),
        },
      },
    } satisfies TodoInclude;
  }

  toBaseTodo(baseTodo: DB_baseTodo): Todo {
    return {
      id: baseTodo.id,
      title: baseTodo.title,
      description: baseTodo.description,
      isCompleted: baseTodo.isCompleted,
      vehicleId: baseTodo.vehicleId,
      dueDate: this.formatDueDate(baseTodo.dueDate),
      dueOdometer: this.formatDueOdometer(baseTodo, baseTodo.vehicle),
      createdData: this.formatCreatedData(baseTodo),
      completedData: this.formatCompletedData(baseTodo),
    };
  }

  private formatCompletedData(todo: DB_baseTodo): Todo["completedData"] {
    if (!todo.isCompleted) {
      return null;
    }

    return {
      user: todo.completedBy
        ? {
            id: todo.completedBy.id,
            name: todo.completedBy.name,
            image: this.fileTransformer.resolveUserImage(todo.completedBy),
          }
        : null,
      date: todo.completedAt_date,
      odometer: this.unitConversion.getOdometerDataByType(
        todo.completedAt_odometer,
        todo.vehicle.odometerType,
      ),
    };
  }

  private formatCreatedData(todo: DB_baseTodo): Todo["createdData"] {
    return {
      user: todo.createdBy
        ? {
            id: todo.createdBy.id,
            name: todo.createdBy.name,
            image: this.fileTransformer.resolveUserImage(todo.createdBy),
          }
        : null,
      date: todo.createdAt,
    };
  }

  formatDueDate(dueDate: Date | null): Todo["dueDate"] {
    if (!dueDate) return null;

    return {
      date: dueDate,
      overdue: new Date() > dueDate,
    };
  }

  formatDueOdometer(
    todo: Pick<DB_baseTodo, "dueOdometer">,
    vehicle: OdometerVehicle,
  ): Todo["dueOdometer"] {
    // Check if todo has any odometer value set
    if (!todo.dueOdometer) {
      return null;
    }

    const todoDueOdometer = todo.dueOdometer ?? 0;
    const vehicleOdometer = vehicle.odometer ?? 0;

    return {
      ...this.unitConversion.getOdometerDataByType(
        todoDueOdometer,
        vehicle.odometerType,
      ),
      overdue: vehicleOdometer >= todoDueOdometer,
      remaining: todoDueOdometer - vehicleOdometer,
    };
  }
}

export type DB_baseTodo = TodoGetPayload<{
  include: ReturnType<TodoFormatterService["DB_include_baseTodo"]>;
}>;

type OdometerVehicle = Pick<Prisma.VehicleModel, "odometerType" | "odometer">;
