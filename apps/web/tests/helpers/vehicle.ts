import { CreateVehicleSchemaType, type TAccessibleVehicle } from "@repo/validation";
import { Page } from "@playwright/test";

export async function generateTestVehicle(
  overrides?: Partial<CreateVehicleSchemaType>,
): Promise<CreateVehicleSchemaType> {
  const { name, type, odometerType, fuelType, ...rest } = overrides || {};

  return {
    // Provide the required fields
    name: name ?? "Test Vehicle",
    type: type ?? "car",
    odometerType: odometerType ?? "KILOMETER",
    fuelType: fuelType ?? "GASOLINE",

    // include any other optional fields from overrides (make/model/year/etc.)
    ...rest,
  };
}

export async function createVehicle(
  page: Page,
  overrides?: Partial<CreateVehicleSchemaType>,
): Promise<CreateVehicleSchemaType & { id?: string }> {
  // Generate a vehicle payload and POST it to the app API using Playwright's request API.
  // Tests configure Playwright's baseURL, so use a root-relative API path.
  const payload = await generateTestVehicle(overrides);

  const res = await page.request.post(`/api/vehicles`, {
    data: payload,
  });

  if (!res.ok()) {
    const body = await res.text().catch(() => "<unreadable body>");
    throw new Error(`Failed to create test vehicle (status: ${res.status()}): ${body}`);
  }

  const { newVehicleId } = (await res.json()) as { newVehicleId: string };

  return {
    id: newVehicleId,
    ...payload,
  };
}

export async function getVehicles(page: Page): Promise<TAccessibleVehicle[]> {
  const res = await page.request.get("/api/vehicles/accessible");

  if (res.ok()) {
    const data = (await res.json()) as TAccessibleVehicle[];
    return data.length > 0 ? data : [];
  }
  throw new Error(`Failed to fetch vehicles: ${await res.text()}`);
}

export async function deleteVehicle(page: Page, vehicleId: string) {
  try {
    await page.request.delete(`/api/vehicles/${vehicleId}`);
  } catch (error) {
    console.error("Error deleting vehicle:", error);
    throw error;
  }
}
