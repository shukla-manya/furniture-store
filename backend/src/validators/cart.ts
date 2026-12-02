import { z } from "zod";

const slug = z.string().min(1).max(200).trim();
const quantity = z.number().int().min(1).max(99);

export const cartItemSchema = z.object({
  slug,
  quantity,
});

export const updateCartSchema = z.object({
  items: z.array(cartItemSchema).max(100),
});

export const addItemSchema = z.object({
  slug,
  quantity: quantity.optional().default(1),
});

export const updateItemQuantitySchema = z.object({
  quantity,
});
