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

const FORMAT_LOCALE = "en-GB";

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
