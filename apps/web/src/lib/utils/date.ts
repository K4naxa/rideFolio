/**
 * All event datetimes are UTC instants. See docs/adr/0001.
 *
 * Three axes, do not conflate:
 *   language → the words. Follows the UI, NOT navigator.language.
 *   region   → the conventions. Fixed to en-GB until the UI is translated.
 *   timeZone → which clock. Viewer's zone today; per-record dateTz later.
 *
 * Nothing outside this file constructs an Intl.DateTimeFormat.
 */

export const FORMAT_LOCALE = "en-GB";

export function getClientLocale() {
  if (typeof navigator !== "undefined") {
    return navigator.languages && navigator.languages.length
      ? navigator.languages[0]
      : navigator.language;
  }
  return "en-US";
}

export function getClientTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone; // "Europe/Helsinki"
}

export function formatDateTime(
  dateStr: string | Date | number,
  options?: Intl.DateTimeFormatOptions,
) {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(FORMAT_LOCALE, {
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
  }).format(date);
}

export function formatDate(dateStr: string | Date | number, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(FORMAT_LOCALE, {
    dateStyle: "medium",
    ...options,
  }).format(date);
}

/** Time only, 24h, in the viewer's zone unless a timeZone is given. */
export function formatTime(
  dateStr: string | Date | number,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(FORMAT_LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
    ...options,
  }).format(new Date(dateStr));
}

export function formatMonthYear(dateStr: string | Date | number, timeZone?: string) {
  return new Intl.DateTimeFormat(FORMAT_LOCALE, {
    month: "long",
    year: "numeric",
    timeZone,
  }).format(new Date(dateStr));
}

export function formatDateMonth(
  dateStr: string | Date | number,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(FORMAT_LOCALE, {
    day: "2-digit",
    month: "short",
    timeZone,
    ...options,
  }).format(new Date(dateStr));
}

export function formatDay(
  dateStr: string | Date | number,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(FORMAT_LOCALE, {
    day: "2-digit",
    timeZone,
    ...options,
  }).format(new Date(dateStr));
}
