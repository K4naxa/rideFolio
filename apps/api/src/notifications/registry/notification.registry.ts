import { Injectable } from "@nestjs/common";
import type { NotificationType } from "@repo/validation";
import {
  AnyNotificationDefinition,
  NotificationDefinition,
} from "./notification-definition.interface";

@Injectable()
export class NotificationRegistry {
  private readonly definitions = new Map<
    NotificationType,
    AnyNotificationDefinition
  >();

  register(definition: AnyNotificationDefinition): void {
    this.definitions.set(definition.type, definition);
  }

  get<TType extends NotificationType>(
    type: TType,
  ): NotificationDefinition<TType> {
    const def = this.definitions.get(type);
    if (!def) throw new Error(`Unknown notification type: ${type}`);

    return def as unknown as NotificationDefinition<TType>;
  }

  has(type: NotificationType): boolean {
    return this.definitions.has(type);
  }
}
