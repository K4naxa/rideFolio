import * as z from "zod";
import { groupMemberRoleCodes } from "./group.types";

export const groupSchema = z.object({
  name: z.string().min(1, "Required").max(50, "50 Character limit passed"),
  description: z
    .string()
    .max(300, "300 Character limit passed")
    .optional()
    .nullable(),
  vehicleIds: z.array(z.string()),
  membersCanAddVehicles: z.preprocess(
    (val) => (typeof val === "string" ? val !== "false" : val),
    z.boolean("Invalid value"),
  ),
});

export type GroupInput = z.infer<typeof groupSchema>;

export const groupInviteSchema = z.object({
  email: z.email("Invalid email address"),
  roleToGrant: z.enum(groupMemberRoleCodes, { message: "Role is required" }),
  groupId: z.cuid2("Invalid group ID"),
});
export type GroupInviteInput = z.infer<typeof groupInviteSchema>;
