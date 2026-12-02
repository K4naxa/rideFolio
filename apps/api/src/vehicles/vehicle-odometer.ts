import type { Prisma } from "prisma/generated/client";

/*
  The vehicle's odometer is its highest known reading: the initial value, or the highest refill or
  service record reading. Taking the highest rather than the latest by date keeps a backdated entry
  from winding it back. lastRefillOdometer is the latest refill's reading, which is also the highest
  one because refill odometers are validated to rise with their datetime.
  Call after every refill and service record write, in the same transaction.
*/
export async function syncVehicleOdometer(tx: Prisma.TransactionClient, vehicleId: string): Promise<void> {
  const vehicle = await tx.vehicle.findUniqueOrThrow({
    where: { id: vehicleId },
    select: { initialOdometer: true },
  });
  const refills = await tx.refill.aggregate({ where: { vehicleId }, _max: { odometer: true } });
  const services = await tx.serviceRecord.aggregate({ where: { vehicleId }, _max: { odometer: true } });

  const readings = [vehicle.initialOdometer, refills._max.odometer, services._max.odometer].filter(
    (reading) => reading !== null,
  );

  await tx.vehicle.update({
    where: { id: vehicleId },
    data: {
      odometer: readings.length ? Math.max(...readings) : null,
      lastRefillOdometer: refills._max.odometer ?? vehicle.initialOdometer,
    },
  });
}
