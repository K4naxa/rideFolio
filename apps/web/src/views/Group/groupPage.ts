import type { DropdownMenuItem } from "@nuxt/ui";
import type { GroupDetails, GroupInvite, GroupMember, GroupMemberRoleCode, Vehicle } from "@repo/validation";
import { useRouter } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";
import { formatNumber } from "@/lib/utils.ts";

/**
 * The contract between GroupView (data, mutations, confirm dialogs) and GroupWorkspace
 * (layout). The workspace only arranges the group and emits what the user asked for;
 * GroupView performs it.
 */
export type GroupWorkspaceProps = {
  group: GroupDetails;
  /** Owner or admin: invite, change roles, remove members. */
  canManage: boolean;
  /** Managers, or every member when the group's rules allow it. */
  canAddVehicles: boolean;
  /** Marks the viewer's own row as "You". */
  currentUserId?: string;
};

export type GroupWorkspaceEmits = {
  invite: [];
  addVehicle: [];
  removeVehicle: [vehicleId: string];
  removeMember: [member: GroupMember];
  changeRole: [userId: string, role: GroupMemberRoleCode];
  cancelInvite: [inviteId: string];
};

/**
 * "Škoda Octavia · ABC-123", skipping whatever the vehicle doesn't have. Make and model
 * are dropped when the name already says them, so the line never repeats the title.
 */
export function vehicleSpec(vehicle: Vehicle) {
  const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(" ");
  const repeatsName = makeModel && vehicle.name.toLowerCase().includes(makeModel.toLowerCase());
  return [repeatsName ? null : makeModel, vehicle.year, vehicle.licensePlate].filter(Boolean).join(" · ");
}

export function vehicleOdometer(vehicle: Vehicle) {
  const { value, unit } = vehicle.odometerData;
  return value == null ? null : `${formatNumber(value, { maximumFractionDigits: 0 })} ${unit}`;
}

/** Menu items for a group vehicle and a pending invite, kept together so their wording stays consistent. */
export function useGroupItemMenus(
  props: GroupWorkspaceProps,
  on: { removeVehicle: (vehicleId: string) => void; cancelInvite: (inviteId: string) => void },
) {
  const router = useRouter();

  function vehicleMenu(vehicle: Vehicle): DropdownMenuItem[] {
    return [
      {
        label: "Open vehicle",
        icon: AppIcons.carFront,
        onSelect: () => void router.push(`/vehicles/${vehicle.id}`),
      },
      ...(props.canAddVehicles
        ? [
            {
              label: "Remove from group",
              icon: AppIcons.trash,
              color: "error" as const,
              class: "text-error",
              onSelect: () => on.removeVehicle(vehicle.id),
            },
          ]
        : []),
    ];
  }

  function inviteMenu(invite: GroupInvite): DropdownMenuItem[] {
    return [
      {
        label: "Cancel invitation",
        icon: AppIcons.close,
        color: "error" as const,
        class: "text-error",
        onSelect: () => on.cancelInvite(invite.id),
      },
    ];
  }

  return { vehicleMenu, inviteMenu };
}
