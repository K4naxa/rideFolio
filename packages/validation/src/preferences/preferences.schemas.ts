import { z } from "zod";
import {
  currencyCodes,
  distanceConsumptionUnitCodes,
  hourConsumptionUnitCodes,
  volumeUnitCodes,
} from "../core";

/**
 * Each branch must name a real column on the user — the API applies this as
 * `prisma.user.update({ data: { [key]: value } })`, so an accepted key with no
 * backing column reaches Prisma as an unknown argument and throws.
 */
export const userPreferenceUpdateSchema = z.discriminatedUnion("key", [
  z.object({
    key: z.literal("volumeUnit"),
    value: z.enum(volumeUnitCodes, {
      message: "Invalid volume unit",
    }),
  }),
  z.object({
    key: z.literal("currency"),
    value: z.enum(currencyCodes, {
      message: "Invalid currency type",
    }),
  }),
  z.object({
    key: z.literal("consumptionUnitCode_distance"),
    value: z.enum(distanceConsumptionUnitCodes, {
      message: "Invalid consumption unit",
    }),
  }),
  z.object({
    key: z.literal("consumptionUnitCode_hour"),
    value: z.enum(hourConsumptionUnitCodes, {
      message: "Invalid consumption unit",
    }),
  }),
]);
export type UserPreferenceUpdateInput = z.infer<
  typeof userPreferenceUpdateSchema
>;
