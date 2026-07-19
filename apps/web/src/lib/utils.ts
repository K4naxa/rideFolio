import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function capitalize(val: string) {
  const lowercased = String(val).toLowerCase();
  return lowercased.charAt(0).toUpperCase() + lowercased.slice(1);
}

export function getInitials(name?: string | null) {
  if (!name) return "U";
  const names = name.split(" ");
  const initials = names.map((n) => n[0]).join("");
  return initials.toUpperCase().slice(0, 2);
}

export function getFaviconUrl(url: string) {
  try {
    const { hostname } = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${hostname}`;
  } catch {
    return "";
  }
}

/**
 * Cleans raw text typed into a decimal field: drops anything that isn't part of a
 * number and keeps at most one leading minus and one decimal separator.
 *
 * Whichever separator the keyboard produced is preserved — a Finnish user types
 * "12,5" and keeps seeing "12,5". Half-finished input ("12,", "-", ".5") survives
 * untouched, so the value can still be typed through character by character.
 */
export function sanitizeDecimalInput(raw: string): string {
  const negative = raw.trimStart().startsWith("-");
  const body = raw.replace(/[^\d.,]/g, "");
  const separator = body.match(/[.,]/)?.[0];
  const sign = negative ? "-" : "";

  if (!separator) return `${sign}${body}`;

  const at = body.indexOf(separator);
  const whole = body.slice(0, at);
  const decimals = body.slice(at + 1).replace(/[.,]/g, "");
  return `${sign}${whole}${separator}${decimals}`;
}

/**
 * Parses text typed into a decimal field. Input that isn't yet a number — empty,
 * a lone "-", a dangling separator with no digits — reads as `undefined` rather
 * than 0, so an empty field never looks like a deliberate zero.
 */
export function parseDecimalInput(raw: string): number | undefined {
  const text = sanitizeDecimalInput(raw).replace(",", ".");
  if (text === "") return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

export const formatBytes = (bytes: number) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

export function getClientLocale() {
  if (typeof navigator !== "undefined") {
    return navigator.languages && navigator.languages.length ? navigator.languages[0] : navigator.language;
  }
  return "en-US";
}

export function formatNumber(num: number | string, options?: Intl.NumberFormatOptions) {
  const number = Number(num);

  return new Intl.NumberFormat(undefined, {
    ...options,
  }).format(number);
}
export function formatDate(dateStr: string | Date | number, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(dateStr);
  const locale = getClientLocale();
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    ...options,
  }).format(date);
}

export function formatDateTime(dateStr: string | Date | number, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(dateStr);
  const locale = getClientLocale();
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
  }).format(date);
}

// DEVELOPMENT UTILITY ONLY
export async function addNetworkDelay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
