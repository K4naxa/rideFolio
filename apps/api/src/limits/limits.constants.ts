import { Prisma } from "prisma/generated/client";

export const FAIR_USE_COUNT_LIMITS: Record<
  Extract<
    Prisma.ModelName,
    | "Refill"
    | "Maintenance"
    | "Note"
    | "Todo"
    | "ShoppingListItem"
    | "QuickLink"
    | "Group"
  >,
  number
> = {
  Refill: 2000,
  Maintenance: 1000,
  Note: 500,
  Todo: 200,
  ShoppingListItem: 200,
  QuickLink: 100,
  Group: 100,
} as const;

export type FAIR_USE_MODEL = keyof typeof FAIR_USE_COUNT_LIMITS;
