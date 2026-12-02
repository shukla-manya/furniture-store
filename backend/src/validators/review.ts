import { z } from "zod";
import { sanitizeForHtml } from "../middleware/sanitize.js";

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).trim().optional().transform((s) => (s ? sanitizeForHtml(s) : s)),
});

export const updateReviewSchema = createReviewSchema.partial();
