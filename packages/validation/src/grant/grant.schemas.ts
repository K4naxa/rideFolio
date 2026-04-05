import z from "zod";

export const redeemCodeSchema = z.string("invalid type").min(1, "Invalid code");
