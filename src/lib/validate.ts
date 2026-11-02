// Input checking with Zod.
import { z } from "zod";

export const OrderSchema = z.object({
  addressId: z.number().int().positive(),
  couponCode: z.string().max(30).optional(),
});

export const AddressSchema = z.object({
  name: z.string().min(1).max(80),
  line1: z.string().min(1).max(200),
  city: z.string().min(1).max(80),
  state: z.string().min(1).max(80),
  pincode: z.string().regex(/^\d{6}$/),
  phone: z.string().regex(/^\d{10}$/),
});

// Checks a request body against a schema. Returns { data } or { error }.
export function validate<T>(schema: z.ZodType<T>, body: unknown): { data?: T; error?: string } {
  try {
    return { data: schema.parse(body) };
  } catch (err: any) {
    return { error: err.errors.map((e: any) => `${e.path.join(".")}: ${e.message}`).join(", ") };
  }
}
