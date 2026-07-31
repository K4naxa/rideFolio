import { defineRegistry } from "../registry";

const currency = defineRegistry({
  USD: { code: "USD", symbol: "$", name: "US Dollar" },
  EUR: { code: "EUR", symbol: "€", name: "Euro" },
  GBP: { code: "GBP", symbol: "£", name: "British Pound" },
  JPY: { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  CNY: { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee" },
  RUB: { code: "RUB", symbol: "₽", name: "Russian Ruble" },
  AUD: { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  CAD: { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
});

export const CURRENCIES = currency.entries;
export const currencyCodes = currency.codes;
export type CurrencyCode = (typeof currencyCodes)[number];

/** Falls back to the raw code so an unknown currency still renders something. */
export function getCurrencySymbol(code: string): string {
  return currency.get(code)?.symbol || code;
}

export function getCurrencyName(code: string): string {
  return currency.get(code)?.name || code;
}
