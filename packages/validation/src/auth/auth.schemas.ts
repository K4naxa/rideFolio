import { z } from "zod";
import { userNameSchema } from "../user/user.schemas.js";

export const userEmailSchema = z.object({
  email: z.email({ message: "Invalid email" }),
});
export type UserEmailInput = z.infer<typeof userEmailSchema>;

export const userPasswordSchema = z.object({
  password: z
    .string("required")
    .min(8, { message: "Password must be atleast 8 characters" }),
});
export type UserPasswordInput = z.infer<typeof userPasswordSchema>;

export const userRegisterSchema = z
  .object({
    username: userNameSchema.shape.name,
    email: z.email({ message: "Email has incorrect form" }),
    password: z
      .string("required")
      .min(8, { message: "Password must be atleast 8 characters" }),
  })
  .refine((data) => data.password, {
    message: "Password required",
    path: ["password"],
  });
export type UserRegisterInput = z.infer<typeof userRegisterSchema>;

export const userLoginSchema = z.object({
  ...userEmailSchema.shape,
  ...userPasswordSchema.shape,
  rememberMe: z.boolean().optional(),
});
export type UserLoginInput = z.infer<typeof userLoginSchema>;

export const userPasswordUpdateSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { message: "Current password is required" }),
    newPassword: z
      .string()
      .min(8, { message: "New password must be at least 8 characters" }),
    newPasswordConfirmation: z
      .string()
      .min(1, { message: "Please confirm your new password" }),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirmation, {
    message: "New password and confirmation do not match",
    path: ["newPasswordConfirmation", "newPassword"],
  })
  .extend({
    revokeOtherSessions: z.preprocess(
      (val) => (typeof val === "string" ? val !== "false" : val),
      z.boolean("Invalid value"),
    ),
  });
export type UserPasswordUpdateInput = z.infer<typeof userPasswordUpdateSchema>;
