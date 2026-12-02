import { z } from "zod";

export const validateCouponSchema = z.object({
  code: z.string().min(1).max(50).trim(),
  subtotal: z.number().min(0),
});

export const createCouponSchema = z.object({
  code: z.string().min(1).max(50).trim().regex(/^[A-Za-z0-9-]+$/, "Code: alphanumeric and hyphens only"),
  type: z.enum(["percent", "fixed"]),
  value: z.number().min(0),
  minOrder: z.number().min(0).optional().default(0),
  maxUses: z.number().int().min(0).optional(),
  validFrom: z.coerce.date().optional(),
  validTo: z.coerce.date().optional(),
});
