import { z } from "zod";
import { NIGERIAN_STATES } from "@/config/nigeria";
import { fullName, phone } from "./auth";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const profileSchema = z.object({
  fullName,
  phone: z.union([phone, z.literal("")]).transform((v) => (v === "" ? null : v)),
});

export const addressSchema = z.object({
  label: optional(40),
  fullName,
  phone,
  line1: z.string().trim().min(3, "Please enter the street address.").max(200),
  line2: optional(200),
  city: z.string().trim().min(2, "Please enter the city or town.").max(80),
  state: z.enum(NIGERIAN_STATES, { message: "Please choose a state." }),
  postalCode: optional(20),
  deliveryInstructions: optional(500),
  isDefault: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});

export type AddressInput = z.infer<typeof addressSchema>;
