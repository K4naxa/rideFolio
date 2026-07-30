import { useUser } from "@/lib/queries/user/user-queries";
import type { Vehicle } from "@repo/validation";

/**
 * Ownership is derived from `vehicle.owner.id`, not a server-sent flag.
 *
 * While the current user is still loading there is no answer yet, so callers
 * get `false` — that hides owner-only affordances for a moment rather than
 * briefly showing them to someone who may not own the vehicle.
 */
export function useVehicleOwnership() {
  const { data: user } = useUser();

  const isOwnedByCurrentUser = (
    vehicle: Pick<Vehicle, "owner"> | undefined | null,
  ) => {
    const userId = user.value?.id;
    if (!userId || !vehicle) return false;
    return vehicle.owner.id === userId;
  };

  return { isOwnedByCurrentUser };
}
