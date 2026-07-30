import { VehicleCreateInput, type Vehicle } from "@repo/validation";
import { Page } from "@playwright/test";

export async function generateTestVehicle(
  overrides?: Partial<VehicleCreateInput>,
): Promise<VehicleCreateInput> {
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
  overrides?: Partial<VehicleCreateInput>,
): Promise<VehicleCreateInput & { id?: string }> {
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

/**
 * Vehicles the signed-in user owns. Ownership comes off `vehicle.owner.id`,
 * so cleanup never touches vehicles merely shared with the user via a group.
 */
export async function getOwnedVehicles(page: Page): Promise<Vehicle[]> {
  const res = await page.request.get("/api/users/me");
  if (!res.ok()) {
    throw new Error(`Failed to fetch current user: ${await res.text()}`);
  }
  const { id: userId } = (await res.json()) as { id: string };

  const vehicles = await getVehicles(page);
  return vehicles.filter((vehicle) => vehicle.owner.id === userId);
}

export async function getVehicles(page: Page): Promise<Vehicle[]> {
  const res = await page.request.get("/api/vehicles");

  if (res.ok()) {
    const data = (await res.json()) as Vehicle[];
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
