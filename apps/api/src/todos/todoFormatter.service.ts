import { Injectable } from '@nestjs/common';
import { BaseTodo } from '@repo/validation';
import { Todo, Vehicle } from 'prisma/generated/client';
import { FileTransformerService } from 'src/encryption/files/file-transformer.service';
import { UnitConversionService } from 'src/utils/unit-conversion.service';
import { TodoGetPayload, TodoInclude } from '../../prisma/generated/models/Todo';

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
          odometer_km: true,
          odometer_hour: true,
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

  DB_include_todoWithVehicle() {
    return {
      createdBy: {
        select: {
          id: true,
          name: true,
          ...this.fileTransformer.DBSelect_UserImage(),
        },
      },
      vehicle: {
        include: {
          vehicleType: {
            select: {
              code: true,
              nameKey: true,
              icon: true,
            },
          },
        },
      },
      completedBy: {
        select: {
          id: true,
          name: true,
          ...this.fileTransformer.DBSelect_UserImage(),
        },
      },
    };
  }

  toBaseTodo(baseTodo: DB_baseTodo): BaseTodo {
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

  private formatCompletedData(todo: DB_baseTodo): BaseTodo['completedData'] {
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
        todo.vehicle.odometerType === 'HOUR' ? todo.completedAt_hour || 0 : todo.completedAt_km || 0,
        todo.vehicle.odometerType,
      ),
    };
  }

  private formatCreatedData(todo: DB_baseTodo): BaseTodo['createdData'] {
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

  formatDueDate(dueDate: Date | null): BaseTodo['dueDate'] {
    if (!dueDate) return null;

    return {
      date: dueDate,
      overdue: new Date() > dueDate,
    };
  }

  formatDueOdometer(todo: Todo, vehicle: OdometerVehicle): BaseTodo['dueOdometer'] {
    // Check if todo has any odometer value set
    if (!todo.dueOdometer_hour && !todo.dueOdometer_km) {
      return null;
    }

    const todoBaseOdometer = this.getTodoBaseOdometer(todo, vehicle);
    const vehicleBaseOdometer = this.getVehicleBaseOdometer(vehicle);

    return {
      ...this.unitConversion.getOdometerDataByType(todoBaseOdometer, vehicle.odometerType),
      overdue: vehicleBaseOdometer >= todoBaseOdometer,
      remaining: todoBaseOdometer - vehicleBaseOdometer,
    };
  }

  private getVehicleBaseOdometer(vehicle: OdometerVehicle): number {
    return vehicle.odometerType === 'HOUR' ? vehicle.odometer_hour || 0 : vehicle.odometer_km || 0;
  }

  private getTodoBaseOdometer(todo: Todo, vehicle: OdometerVehicle): number {
    return vehicle.odometerType === 'HOUR' ? todo.dueOdometer_hour || 0 : todo.dueOdometer_km || 0;
  }
}

export type DB_baseTodo = TodoGetPayload<{ include: ReturnType<TodoFormatterService['DB_include_baseTodo']> }>;

type OdometerVehicle = Pick<Vehicle, 'odometerType' | 'odometer_km' | 'odometer_hour'>;
