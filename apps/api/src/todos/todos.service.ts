import { Injectable } from "@nestjs/common";
import { AppNotFoundException } from "src/exceptions";
import {
  CompletedTodoQuery,
  CompletedTodos,
  Todo,
  TodoInput,
} from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { TodoFormatterService } from "src/todos/todoFormatter.service";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";

/** How far back the "recent" completed-todo window reaches. */
const RECENT_COMPLETED_MONTHS = 3;

function recentCompletedCutoff(): Date {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - RECENT_COMPLETED_MONTHS);
  return cutoff;
}

/** Overdue on either signal floats a todo to the top. Lower sorts first. */
function overdueRank(todo: Todo): number {
  return todo.dueDate?.overdue || todo.dueOdometer?.overdue ? 0 : 1;
}

@Injectable()
export class TodosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly unitConversion: UnitConversionService,
    private readonly authValidation: AuthValidationService,
    private readonly todoFormatter: TodoFormatterService,
  ) {}

  async createTodo(
    userSession: UserSession,
    todoDto: TodoInput,
  ): Promise<Todo> {
    // validate and enforce access
    const vehicle = await this.authValidation.canCreateRecord(
      userSession.user.id,
      todoDto.vehicleId,
      "Todo",
    );

    const newTodo = await this.prisma.$transaction(async (tx) => {
      return tx.todo.create({
        data: {
          vehicleId: todoDto.vehicleId,
          title: todoDto.title,
          description: todoDto.description,
          isCompleted: false,
          dueDate: todoDto.dueDate ? new Date(todoDto.dueDate) : null,
          dueOdometer: todoDto.dueOdometer
            ? this.unitConversion.normalizeOdometer(
                todoDto.dueOdometer,
                vehicle.odometerType,
              )
            : null,
          createdById: userSession.user.id,
        },
        include: this.todoFormatter.DB_include_baseTodo(),
      });
    });

    return this.todoFormatter.toBaseTodo(newTodo);
  }

  async getActiveTodos(userSession: UserSession): Promise<Todo[]> {
    const todos = await this.prisma.todo.findMany({
      where: {
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        isCompleted: false,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
      // Undated todos are a backlog, so they sort behind everything with a deadline.
      orderBy: [
        { dueDate: { sort: "asc", nulls: "last" } },
        { createdAt: "desc" },
      ],
    });

    const formattedTodos = todos.map((todo) =>
      this.todoFormatter.toBaseTodo(todo),
    );

    // Odometer overdue is derived from the vehicle's current reading, so it cannot be
    // expressed in the SQL ordering. Sort is stable, so the due-date order survives
    // inside each group.
    return formattedTodos.sort((a, b) => overdueRank(a) - overdueRank(b));
  }

  async getCompletedTodos(
    userSession: UserSession,
    query: CompletedTodoQuery,
  ): Promise<CompletedTodos> {
    // An unreachable vehicleId simply yields nothing — the access filter still applies,
    // so this never leaks whether the vehicle exists.
    const scope = {
      ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      ...(query.vehicleId ? { vehicleId: query.vehicleId } : {}),
      isCompleted: true,
    };

    const [todos, total] = await this.prisma.$transaction([
      this.prisma.todo.findMany({
        where: {
          ...scope,
          ...(query.range === "recent"
            ? { completedAt_date: { gte: recentCompletedCutoff() } }
            : {}),
        },
        include: this.todoFormatter.DB_include_baseTodo(),
        // Legacy rows can have no completion date; they sort last rather than first.
        orderBy: [
          { completedAt_date: { sort: "desc", nulls: "last" } },
          { createdAt: "desc" },
        ],
      }),
      this.prisma.todo.count({ where: scope }),
    ]);

    return {
      items: todos.map((todo) => this.todoFormatter.toBaseTodo(todo)),
      total,
    };
  }
  async getTodoById(userSession: UserSession, todoId: string): Promise<Todo> {
    const todo = await this.prisma.todo.findUnique({
      where: {
        id: todoId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });

    if (!todo) throw new AppNotFoundException();

    return this.todoFormatter.toBaseTodo(todo);
  }

  async getVehicleTodos(
    userSession: UserSession,
    vehicleId: string,
  ): Promise<Todo[]> {
    // Validate vehicle access
    await this.authValidation.hasAccessToVehicle(
      userSession.user.id,
      vehicleId,
    );

    // fetch todos
    const todos = await this.prisma.todo.findMany({
      where: { vehicleId },
      include: this.todoFormatter.DB_include_baseTodo(),
      // Array form: multi-key ordering needs a defined precedence.
      orderBy: [
        { isCompleted: "asc" },
        { dueDate: { sort: "asc", nulls: "last" } },
        { createdAt: "asc" },
      ],
    });

    return todos.map((todo) => this.todoFormatter.toBaseTodo(todo));
  }

  async toggleTodoCompletion(
    userSession: UserSession,
    todoId: string,
    complete: boolean,
  ): Promise<Todo> {
    // Find the vehicle and validate access
    const vehicle = await this.prisma.todo
      .findUniqueOrThrow({
        where: {
          id: todoId,
          ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        },
        select: { vehicle: { select: { odometer: true } } },
      })
      .then((r) => r.vehicle);

    // if toggling !complete
    if (!complete) {
      const updatedTodo = await this.prisma.todo.update({
        where: { id: todoId },
        data: {
          isCompleted: complete,
          completedById: null,
          completedAt_date: null,
          completedAt_odometer: null,
        },
        include: this.todoFormatter.DB_include_baseTodo(),
      });
      return this.todoFormatter.toBaseTodo(updatedTodo);
    }

    const updatedTodo = await this.prisma.todo.update({
      where: { id: todoId },
      data: {
        isCompleted: true,
        completedById: userSession.user.id,
        completedAt_date: new Date(),
        completedAt_odometer: vehicle.odometer,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });
    return this.todoFormatter.toBaseTodo(updatedTodo);
  }

  async deleteTodo(userSession: UserSession, todoId: string) {
    await this.prisma.todo.delete({
      where: {
        id: todoId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
    });
  }

  async updateTodo(
    userSession: UserSession,
    todoId: string,
    todoDto: TodoInput,
  ): Promise<Todo> {
    const vehicle = await this.prisma.todo
      .findFirstOrThrow({
        where: {
          id: todoId,
          ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        },
        select: { vehicle: true },
      })
      .then((r) => r.vehicle);

    // Normalize odometer values
    const { dueOdometer, dueDate, ...directFields } = todoDto;
    const normalizedDueOdometer = dueOdometer
      ? this.unitConversion.normalizeOdometer(dueOdometer, vehicle.odometerType)
      : null;

    // Update
    const updatedTodo = await this.prisma.todo.update({
      where: { id: todoId },
      data: {
        ...directFields,
        dueDate: dueDate ? new Date(dueDate) : null,
        dueOdometer: normalizedDueOdometer,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });

    return this.todoFormatter.toBaseTodo(updatedTodo);
  }
}
