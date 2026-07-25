import type { NotificationMetaMap, NotificationType } from "@repo/validation";

export interface NotificationDefinition<
  TType extends NotificationType = NotificationType,
> {
  type: TType;
  requiresAction: boolean;
  defaultTitle: string;
  buildMessage: (meta: NotificationMetaMap[TType]) => string;

  /** optional: which modal/action to trigger on the frontend */
  modalType?: string;
  /** optional: TTL in seconds */
  ttlSeconds?: number;
}

/**
 * A *distributed* union of every specialized definition:
 *   NotificationDefinition<'GROUP_INVITE'> | NotificationDefinition<'GROUP_MEMBER_REMOVED'> | ...
 *
 * Needed because NotificationDefinition<T> is contravariant in T (via
 * `buildMessage`), so a narrow definition is NOT assignable to
 * NotificationDefinition<NotificationType>. Each concrete definition IS a member
 * of this union, so registries and definition arrays can hold them soundly.
 */

export type AnyNotificationDefinition =
  | NotificationDefinition<"GROUP_INVITE">
  | NotificationDefinition<"GROUP_MEMBER_REMOVED">
  | NotificationDefinition<"GROUP_ROLE_UPDATED">
  | NotificationDefinition<"GROUP_DISBANDED">
  | NotificationDefinition<"GROUP_VEHICLE_REMOVED">;
