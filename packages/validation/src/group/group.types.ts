import type { ImageAsset } from "../file";
import type { BasicVehicle, TVehicleOwner } from "../vehicle";

// Group member roles
export const GROUP_MEMBER_ROLES = {
  OWNER: {
    code: "OWNER",
    label: "Owner",
    nameKey: "group.memberRoles.owner",
    descriptionKey: "group.memberRoles.ownerDescription",
    description: "Full access to the group and its settings",
  },
  ADMIN: {
    code: "ADMIN",
    label: "Admin",
    nameKey: "group.memberRoles.admin",
    descriptionKey: "group.memberRoles.adminDescription",
    description: "Can manage members and settings",
  },
  MEMBER: {
    code: "MEMBER",
    label: "Member",
    nameKey: "group.memberRoles.member",
    descriptionKey: "group.memberRoles.memberDescription",
    description: "Can add and edit logs and vehicles",
  },
};
export type GroupMemberRoleCode = keyof typeof GROUP_MEMBER_ROLES;
export const groupMemberRoleCodes = Object.keys(
  GROUP_MEMBER_ROLES,
) as GroupMemberRoleCode[];
export function getGroupMemberRoleLabel(roleCode: GroupMemberRoleCode): string {
  return GROUP_MEMBER_ROLES[roleCode]?.label || "group.memberRoles.unknown";
}

export const GROUP_INVITE_STATES = {
  PENDING: {
    code: "PENDING",
    label: "Pending",
    nameKey: "group.inviteStates.pending",
  },
  ACCEPTED: {
    code: "ACCEPTED",
    label: "Accepted",
    nameKey: "group.inviteStates.accepted",
  },
  DECLINED: {
    code: "DECLINED",
    label: "Declined",
    nameKey: "group.inviteStates.declined",
  },
};
export type GroupInviteStateCode = keyof typeof GROUP_INVITE_STATES;
export const groupInviteStateCodes = Object.keys(
  GROUP_INVITE_STATES,
) as GroupInviteStateCode[];
export function getGroupInviteStateLabel(
  stateCode: GroupInviteStateCode,
): string {
  return GROUP_INVITE_STATES[stateCode]?.label || "group.inviteStates.unknown";
}

// Data types

/** How many members a `GroupSummary` carries for its avatar group. */
export const GROUP_MEMBER_PREVIEW_LIMIT = 4;

/** Minimal member identity — enough to render an avatar. */
export type GroupMemberPreview = {
  id: string;
  name: string;
  image: ImageAsset | null;
};

/**
 * List-tier group payload: everything needed to render a group in a list
 * without loading its members, invites or vehicles.
 */
export type GroupSummary = {
  id: string;
  name: string;
  description: string | null;
  userRole: GroupMemberRoleCode;
  memberCount: number;
  vehicleCount: number;
  /** Capped at GROUP_MEMBER_PREVIEW_LIMIT — never the full member list. */
  memberPreview: GroupMemberPreview[];
};

/**
 * Detail-tier group payload. Structurally a superset of `GroupSummary`, so
 * anything that renders a summary also accepts a `GroupDetails`.
 */
export type GroupDetails = GroupSummary & {
  createdAt: Date;

  rules: {
    membersCanAddVehicles: boolean;
  };

  members: GroupMember[];
  invites?: GroupInvite[];
  vehicles: GroupVehicle[];
};

export type GroupInvite = {
  id: string;
  email: string;
  roleToGrant: GroupMemberRoleCode;
  state: GroupInviteStateCode;
  createdAt: Date;
};

export type GroupMember = {
  role: GroupMemberRoleCode;
  createdAt: Date;
  /** Email is only exposed to members who can manage the group. */
  user: GroupMemberPreview & { email?: string };
};

export type GroupVehicle = {
  addedAt: Date;
  isCurrentUserOwner: boolean;
  data: BasicVehicle;
  owner: TVehicleOwner;
};
