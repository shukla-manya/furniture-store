import { z } from "zod";
import { sanitizeForHtml } from "../middleware/sanitize.js";

export const createProductSchema = z.object({
  name: z.string().min(1, "Name required").max(200).trim().transform(sanitizeForHtml),
  slug: z.string().min(1).max(200).trim().regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, numbers, hyphens only"),
  description: z.string().max(5000).trim().transform(sanitizeForHtml).optional(),
  price: z.number().min(0),
  category: z.string().min(1).max(100).trim().transform(sanitizeForHtml),
  stock: z.number().int().min(0).optional().default(0),
  images: z.array(z.string().url()).max(20).optional().default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const updateStockSchema = z.object({
  stock: z.coerce.number().int().min(0),
});
