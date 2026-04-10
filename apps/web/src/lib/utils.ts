import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { useTimeAgoIntl } from "@vueuse/core";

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
