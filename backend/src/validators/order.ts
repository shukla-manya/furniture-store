import { z } from "zod";
import { addressSchema } from "./address.js";

const deliveryOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  price: z.number().min(0),
  days: z.string().min(1),
});

const orderItemSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  price: z.number().min(0),
  quantity: z.number().int().min(1),
});

export const createOrderSchema = z.object({
  address: addressSchema,
  deliveryOption: deliveryOptionSchema,
  items: z.array(orderItemSchema).min(1).max(100),
  subtotal: z.number().min(0),
  tax: z.number().min(0),
  deliveryFee: z.number().min(0),
  discount: z.number().min(0).optional().default(0),
  total: z.number().min(0),
  couponCode: z.string().max(50).trim().optional(),
});

export const confirmPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "failed", "shipped", "delivered", "cancelled", "refunded"]),
});
