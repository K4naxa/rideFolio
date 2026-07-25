import { Prisma, VehiclePartLocation } from "prisma/generated/client";
import type { VehicleTypesResult } from "./vehicle-types";

export interface VehiclePartLocationsResult {
  // Car locations
  car_fl: VehiclePartLocation;
  car_fr: VehiclePartLocation;
  car_rl: VehiclePartLocation;
  car_rr: VehiclePartLocation;
  car_front: VehiclePartLocation;
  car_rear: VehiclePartLocation;
  // Motorcycle locations
  moto_front: VehiclePartLocation;
  moto_rear: VehiclePartLocation;
  // Helper collections
  carWheelLocs: VehiclePartLocation[];
  motoFrontRear: VehiclePartLocation[];
}

export async function seedVehiclePartLocations(
  tx: Prisma.TransactionClient,
  vehicleTypes: VehicleTypesResult,
): Promise<VehiclePartLocationsResult> {
  console.log("📍 Seeding vehicle part locations...");

  const { car, motorcycle, boat, other } = vehicleTypes;

  // Car locations
  const car_fl = await tx.vehiclePartLocation.create({
    data: {
      code: "front_left",
      name: "Front Left",
      vehicleTypeId: car.id,
      nameKey: "vehicle.part.locations.front_left",
    },
  });
  const car_fr = await tx.vehiclePartLocation.create({
    data: {
      code: "front_right",
      name: "Front Right",
      vehicleTypeId: car.id,
      nameKey: "vehicle.part.locations.front_right",
    },
  });
  const car_rl = await tx.vehiclePartLocation.create({
    data: {
      code: "rear_left",
      name: "Rear Left",
      vehicleTypeId: car.id,
      nameKey: "vehicle.part.locations.rear_left",
    },
  });
  const car_rr = await tx.vehiclePartLocation.create({
    data: {
      code: "rear_right",
      name: "Rear Right",
      vehicleTypeId: car.id,
      nameKey: "vehicle.part.locations.rear_right",
    },
  });
  const car_front = await tx.vehiclePartLocation.create({
    data: {
      code: "front",
      name: "Front",
      vehicleTypeId: car.id,
      nameKey: "vehicle.part.locations.front",
    },
  });
  const car_rear = await tx.vehiclePartLocation.create({
    data: {
      code: "rear",
      name: "Rear",
      vehicleTypeId: car.id,
      nameKey: "vehicle.part.locations.rear",
    },
  });

  // Motorcycle locations
  const moto_front = await tx.vehiclePartLocation.create({
    data: {
      code: "front",
      name: "Front",
      vehicleTypeId: motorcycle.id,
      nameKey: "vehicle.part.locations.front",
    },
  });
  const moto_rear = await tx.vehiclePartLocation.create({
    data: {
      code: "rear",
      name: "Rear",
      vehicleTypeId: motorcycle.id,
      nameKey: "vehicle.part.locations.rear",
    },
  });

  // Boat locations
  await tx.vehiclePartLocation.create({
    data: {
      code: "front",
      name: "Front",
      vehicleTypeId: boat.id,
      nameKey: "vehicle.part.locations.front",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "rear",
      name: "Rear",
      vehicleTypeId: boat.id,
      nameKey: "vehicle.part.locations.rear",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "port",
      name: "Port",
      vehicleTypeId: boat.id,
      nameKey: "vehicle.part.locations.port",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "starboard",
      name: "Starboard",
      vehicleTypeId: boat.id,
      nameKey: "vehicle.part.locations.starboard",
    },
  });

  // Other locations
  await tx.vehiclePartLocation.create({
    data: {
      code: "front_left",
      name: "Front Left",
      vehicleTypeId: other.id,
      nameKey: "vehicle.part.locations.front_left",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "front_right",
      name: "Front Right",
      vehicleTypeId: other.id,
      nameKey: "vehicle.part.locations.front_right",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "rear_left",
      name: "Rear Left",
      vehicleTypeId: other.id,
      nameKey: "vehicle.part.locations.rear_left",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "rear_right",
      name: "Rear Right",
      vehicleTypeId: other.id,
      nameKey: "vehicle.part.locations.rear_right",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "front",
      name: "Front",
      vehicleTypeId: other.id,
      nameKey: "vehicle.part.locations.front",
    },
  });
  await tx.vehiclePartLocation.create({
    data: {
      code: "rear",
      name: "Rear",
      vehicleTypeId: other.id,
      nameKey: "vehicle.part.locations.rear",
    },
  });

  // Helper collections
  const carWheelLocs = [car_fl, car_fr, car_rl, car_rr];
  const motoFrontRear = [moto_front, moto_rear];

  console.log("✅ Vehicle part locations seeded");

  return {
    car_fl,
    car_fr,
    car_rl,
    car_rr,
    car_front,
    car_rear,
    moto_front,
    moto_rear,
    carWheelLocs,
    motoFrontRear,
  };
}
