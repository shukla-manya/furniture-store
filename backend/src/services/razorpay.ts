import crypto from "crypto";
import Razorpay from "razorpay";
import { env } from "../config/env.js";

export const razorpay =
  env.razorpayKeyId && env.razorpayKeySecret
    ? new Razorpay({
        key_id: env.razorpayKeyId,
        key_secret: env.razorpayKeySecret,
      })
    : null;

export function createOrder(amountInPaise: number, currency = "INR") {
  if (!razorpay) throw new Error("Razorpay not configured");
  return razorpay.orders.create({ amount: amountInPaise, currency });
}

export async function fetchOrder(orderId: string): Promise<{ id: string; amount: number; currency: string } | null> {
  if (!razorpay) return null;
  try {
    const order = await razorpay.orders.fetch(orderId);
    return order ? { id: order.id, amount: Number(order.amount), currency: order.currency } : null;
  } catch {
    return null;
  }
}

export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  if (!env.razorpayKeySecret) return false;
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac("sha256", env.razorpayKeySecret)
    .update(body)
    .digest("hex");
  return expected === signature;
}

export async function createRefund(
  paymentId: string,
  amountInPaise: number
): Promise<{ id: string } | null> {
  if (!razorpay) return null;
  try {
    const refund = await razorpay.payments.refund(paymentId, { amount: amountInPaise });
    return refund ? { id: refund.id } : null;
  } catch {
    return null;
  }
}

export function verifyWebhookSignature(rawBody: string | Buffer, signature: string): boolean {
  if (!env.razorpayWebhookSecret || !signature) return false;
  const expected = crypto
    .createHmac("sha256", env.razorpayWebhookSecret)
    .update(rawBody)
    .digest("hex");
  return expected === signature;
}
