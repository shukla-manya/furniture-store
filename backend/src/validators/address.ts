import { z } from "zod";
import { sanitizeForHtml } from "../middleware/sanitize.js";

const pincode = z.string().regex(/^\d{6}$/, "Pincode must be 6 digits").trim();
const phone = z.string().min(10).max(15).trim();

export const addressSchema = z.object({
  label: z.string().max(50).trim().transform(sanitizeForHtml).optional(),
  name: z.string().min(1, "Name required").max(100).trim().transform(sanitizeForHtml),
  phone,
  line1: z.string().min(1, "Address line 1 required").max(200).trim().transform(sanitizeForHtml),
  line2: z.string().max(200).trim().transform(sanitizeForHtml).optional(),
  city: z.string().min(1, "City required").max(100).trim().transform(sanitizeForHtml),
  state: z.string().min(1, "State required").max(100).trim().transform(sanitizeForHtml),
  pincode,
});

export const addressUpdateSchema = addressSchema.partial();
