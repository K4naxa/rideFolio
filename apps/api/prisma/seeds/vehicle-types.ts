import { PartPosition, Prisma, VehicleType } from "prisma/generated/client";

export interface VehicleTypesResult {
  car: VehicleType;
  motorcycle: VehicleType;
  boat: VehicleType;
  other: VehicleType;
}

export async function seedVehicleTypes(tx: Prisma.TransactionClient) {
  console.log("🚗 Seeding vehicle types...");

  const types: {
    code: string;
    nameKey: string;
    name: string;
    allowedPositions: PartPosition[];
    icon: string;
  }[] = [
    {
      code: "car",
      name: "Car",
      icon: "car",
      nameKey: "vehicle.types.car",
      allowedPositions: ["FRONT", "REAR", "FRONT_LEFT", "FRONT_RIGHT", "REAR_LEFT", "REAR_RIGHT", "LEFT", "RIGHT"],
    },
    {
      code: "motorcycle",
      name: "Motorcycle",
      icon: "motorcycle",
      nameKey: "vehicle.types.motorcycle",
      allowedPositions: ["FRONT", "REAR", "LEFT", "RIGHT"],
    },
    {
      code: "boat",
      name: "Boat",
      icon: "boat",
      nameKey: "vehicle.types.boat",
      allowedPositions: ["PORT", "STARBOARD", "BOW", "STERN"],
    },
    {
      code: "other",
      name: "Other",
      icon: "otherVehicle",
      nameKey: "vehicle.types.other",
      allowedPositions: ["FRONT", "REAR", "FRONT_LEFT", "FRONT_RIGHT", "REAR_LEFT", "REAR_RIGHT", "LEFT", "RIGHT"],
    },
  ];

  for (const t of types) {
    await tx.vehicleType.upsert({
      where: { code: t.code },
      update: { allowedPositions: t.allowedPositions },
      create: t,
    });
  }

  console.log("✅ Vehicle types seeded");
}
