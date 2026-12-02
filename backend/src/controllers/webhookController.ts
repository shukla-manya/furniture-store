import { type Request, type Response } from "express";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";
import { Coupon } from "../models/Coupon.js";
import { WebhookEvent } from "../models/WebhookEvent.js";
import { verifyWebhookSignature } from "../services/razorpay.js";
import { sendOrderConfirmedEmail } from "../services/email.js";
import { emitOrderUpdated, emitAdminNotification } from "../socket/index.js";
import { env } from "../config/env.js";

const DELIVERY_DAYS: Record<string, { min: number; max: number }> = {
  standard: { min: 5, max: 7 },
  express: { min: 2, max: 3 },
};

type WebhookPayload = {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; status?: string; amount?: number } };
  };
};

export async function razorpayWebhook(req: Request, res: Response): Promise<void> {
  const rawBody = req.body as Buffer | undefined;
  if (!rawBody || !Buffer.isBuffer(rawBody)) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const signature = typeof req.headers["x-razorpay-signature"] === "string" ? req.headers["x-razorpay-signature"] : "";
  if (!env.razorpayWebhookSecret) {
    res.status(503).json({ error: "Webhook not configured" });
    return;
  }
  if (!verifyWebhookSignature(rawBody, signature)) {
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody.toString("utf8")) as WebhookPayload;
  } catch {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }

  const event = payload?.event;
  const eventId = typeof req.headers["x-razorpay-event-id"] === "string" ? req.headers["x-razorpay-event-id"] : null;

  if (!event) {
    res.status(400).json({ error: "Missing event" });
    return;
  }

  if (eventId) {
    const existing = await WebhookEvent.findOne({ eventId });
    if (existing) {
      res.status(200).json({ received: true });
      return;
    }
  }

  if (event === "payment.captured") {
    const payment = payload.payload?.payment?.entity;
    const razorpayOrderId = payment?.order_id;
    const paymentId = payment?.id;
    if (!razorpayOrderId || !paymentId) {
      res.status(200).json({ received: true });
      return;
    }
    const order = await Order.findOne({ razorpayOrderId });
    if (!order) {
      if (eventId) await WebhookEvent.create({ eventId, event });
      res.status(200).json({ received: true });
      return;
    }
    if (order.razorpayPaymentId) {
      if (eventId) await WebhookEvent.create({ eventId, event }).catch(() => {});
      res.status(200).json({ received: true });
      return;
    }
    const range = DELIVERY_DAYS[order.deliveryOption?.id] ?? DELIVERY_DAYS.standard;
    const estimated = new Date();
    estimated.setDate(estimated.getDate() + range.max);
    order.status = "confirmed";
    order.razorpayPaymentId = paymentId;
    order.estimatedDelivery = estimated;
    await order.save();
    if (order.couponCode && !order.couponUsageRecorded) {
      await Coupon.findOneAndUpdate(
        { code: String(order.couponCode).toUpperCase() },
        { $inc: { usedCount: 1 } }
      );
      order.couponUsageRecorded = true;
      await order.save();
    }
    const orderId = order._id.toString();
    emitOrderUpdated(orderId, { orderId, status: order.status, estimatedDelivery: order.estimatedDelivery });
    emitAdminNotification("order:updated", { orderId, status: order.status });
    User.findById(order.userId)
      .select("email name")
      .lean()
      .then((u) => { if (u?.email) void sendOrderConfirmedEmail(order, u.email, u.name); })
      .catch(() => {});
    if (eventId) await WebhookEvent.create({ eventId, event }).catch(() => {});
    res.status(200).json({ received: true });
    return;
  }

  if (event === "payment.failed") {
    const payment = payload.payload?.payment?.entity;
    const razorpayOrderId = payment?.order_id;
    if (razorpayOrderId) {
      await Order.findOneAndUpdate(
        { razorpayOrderId, status: "pending" },
        { $set: { status: "failed" } }
      );
    }
    if (eventId) await WebhookEvent.create({ eventId, event }).catch(() => {});
    res.status(200).json({ received: true });
    return;
  }

  if (eventId) await WebhookEvent.create({ eventId, event }).catch(() => {});
  res.status(200).json({ received: true });
}
