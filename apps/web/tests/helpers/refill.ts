import type { TRefillForClient } from "@repo/validation";
import { Page } from "@playwright/test";

export type SeedRefillPayload = {
  vehicleId: string;
  date?: Date;
  odometer?: number;
  fuelAmount?: number;
  fullRefill?: boolean;
  skippedRefill?: boolean;
  pricePerUnit?: number;
  costTotal?: number;
  notes?: string;
};

/**
 * Seeds a refill straight through the API — used by read/edit/delete tests so
 * they don't depend on the create-via-UI flow passing first.
 */
export async function createRefill(page: Page, payload: SeedRefillPayload): Promise<TRefillForClient> {
  const { vehicleId, date, odometer, fuelAmount, ...rest } = payload;

  const res = await page.request.post("/api/refills", {
    data: {
      vehicleId,
      date: (date ?? new Date()).toISOString(),
      odometer: odometer ?? 10500,
      fuelAmount: fuelAmount ?? 40,
      fullRefill: payload.fullRefill ?? true,
      skippedRefill: payload.skippedRefill ?? false,
      ...rest,
    },
  });

  if (!res.ok()) {
    const body = await res.text().catch(() => "<unreadable body>");
    throw new Error(`Failed to seed test refill (status: ${res.status()}): ${body}`);
  }

  return (await res.json()) as TRefillForClient;
}
