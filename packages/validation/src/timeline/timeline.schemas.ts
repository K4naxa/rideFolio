import { z } from "zod";
import { TimelineEventTypes } from "./timeline.types";
import { timeZoneValidation } from "../core";

/**
 * A repeated query param (`?k=a&k=b`) arrives as an array, but a single one
 * (`?k=a`) arrives as a bare string — so every list filter has to accept both
 * or it breaks precisely when one item is selected.
 */
const arrayParam = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (val) => (val == null || Array.isArray(val) ? val : [val]),
    z.array(item),
  );

export const timelineQuerySchema = z.object({
  vehicleIds: arrayParam(z.cuid2("Invalid vehicle ID")).optional().nullable(),
  cursor: z.coerce.date().optional().nullable(),
  eventTypes: arrayParam(z.enum(TimelineEventTypes)).optional().nullable(),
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
    .optional(),
});

export type TimelineQueryInput = z.infer<typeof timelineQuerySchema>;
