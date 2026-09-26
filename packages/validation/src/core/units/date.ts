import z from "zod";
import { addMonths, startOfMonth, subMonths } from "date-fns";
import { TZDate } from "@date-fns/tz";

export const timeZoneValidation = z
  .string()
  .refine((v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }, "Invalid IANA time zone")
  .default("UTC");

export const exclusiveMonthEnd = (instant: Date, tz: string) =>
  new Date(startOfMonth(addMonths(new TZDate(instant, tz), 1)).getTime());

export const monthsBefore = (instant: Date, tz: string, n: number) =>
  new Date(subMonths(new TZDate(instant, tz), n).getTime());
