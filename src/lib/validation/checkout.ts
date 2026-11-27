import { z } from "zod";
import { NIGERIAN_STATES } from "@/config/nigeria";
import { email, fullName, phone } from "./auth";

export const cartItemsSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
  .min(1)
  .max(30);

export const discountCodeSchema = z
  .string()
  .trim()
  .max(32)
  .transform((s) => s.toUpperCase())
  .refine((s) => s === "" || /^[A-Z0-9_-]{3,32}$/.test(s), "That code isn't valid.");

export const stateSchema = z.enum(NIGERIAN_STATES);

export const quoteInputSchema = z.object({
  items: cartItemsSchema,
  discountCode: discountCodeSchema.optional(),
  state: stateSchema.optional(),
  email: z.string().optional(),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const checkoutSchema = z.object({
  idempotencyKey: z.uuid(),
  fullName,
  email,
  phone,
  addressLine1: z.string().trim().min(3, "Please enter the street address.").max(200),
  addressLine2: optionalText(200),
  city: z.string().trim().min(2, "Please enter the city or town.").max(80),
  state: z.enum(NIGERIAN_STATES, { message: "Please choose a state." }),
  deliveryInstructions: optionalText(500),
  paymentMethod: z.enum(["paystack", "flutterwave", "bank_transfer", "pay_on_delivery"], { message: "Please choose how you'd like to pay." }),
  discountCode: discountCodeSchema.optional(),
  saveAddress: z.boolean().optional(),
  items: cartItemsSchema,
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const trackSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^RSH-\d{6,}$/, "Order numbers look like RSH-100123."),
  email,
});
