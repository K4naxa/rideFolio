/**
 * A value paired with the unit it was rendered in.
 *
 * Domain-less on purpose: refills, maintenance, todos and vehicle stats all
 * carry these, so it lives here rather than in `vehicle/` (where it used to
 * sit, dragging every one of those domains into a vehicle import).
 */
export type Measurement = {
  value: number | null;
  unit: string;
  type?: string;
};
