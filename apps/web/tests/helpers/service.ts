import type { ServiceBodyCreate } from "@repo/validation";
import { Page } from "@playwright/test";

export type SeedServiceRecordPayload = {
  vehicleId: string;
  date?: Date;
  odometer?: number;
  title?: string;
  serviceProvider?: string;
  costTotal?: number;
  notes?: string;
  parts?: ServiceBodyCreate["parts"];
};

/**
 * Seeds a service record straight through the API — used by read/edit/delete
 * tests so they don't depend on the create-via-UI flow passing first.
 *
 * Unlike `createRefill`, the controller does not hand back the created record
 * (`POST /services` returns `{ status: "success" }`), so there is no id to
 * return here. Callers find the seeded record again through the UI — the
 * timeline search, keyed off a unique `title`.
 */
export async function createServiceRecord(page: Page, payload: SeedServiceRecordPayload): Promise<void> {
  const { vehicleId, date, odometer, title, parts, ...rest } = payload;

  const res = await page.request.post("/api/services", {
    data: {
      vehicleId,
      date: (date ?? new Date()).toISOString(),
      odometer: odometer ?? 10500,
      title: title ?? "Test service",
      parts: parts ?? [],
      ...rest,
    },
  });

  if (!res.ok()) {
    const body = await res.text().catch(() => "<unreadable body>");
    throw new Error(`Failed to seed test service record (status: ${res.status()}): ${body}`);
  }
}
