import { z } from "zod";
import { TimelineEventTypes } from "./timeline.types";
import { timeZoneValidation } from "../core";

export const timelineQuerySchema = z.object({
  vehicleIds: z.array(z.cuid2("Invalid vehicle ID")).optional().nullable(),
  cursor:  z.coerce.date().optional().nullable(),
  eventTypes: z.preprocess(
    (val) => (typeof val === "string" ? [val] : val),
    z.array(z.enum(TimelineEventTypes)),
  ).optional().nullable(),
  startDate: z.coerce.date().optional().nullable(),
  endDate: z.coerce.date().optional().nullable(),
  timeZone: timeZoneValidation,
  /**
   * Free text over each type's own prose — refill notes, maintenance titles,
   * providers and notes, todo titles and descriptions. Empty strings become
   * undefined so a cleared search box is not a filter.
   */
  search: z
    .string()
    .trim()
    .max(120)
    .transform((value) => value || undefined)
    .optional()
});

export type TimelineQueryInput = z.infer<typeof timelineQuerySchema>;
