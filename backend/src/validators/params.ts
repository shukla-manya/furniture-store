import { z } from "zod";

export const mongoIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const slugParamSchema = z.object({
  slug: z.string().min(1).max(200),
});

export const idParamSchema = z.object({
  id: z.string().min(1),
});
