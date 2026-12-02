import { type Request, type Response } from "express";
import { Order, type IOrderAddress, type OrderStatus } from "../models/Order.js";
import { User } from "../models/User.js";
import { Coupon } from "../models/Coupon.js";
import { createOrder as createRazorpayOrder, verifyPaymentSignature, fetchOrder as fetchRazorpayOrder, createRefund } from "../services/razorpay.js";
import { sendOrderConfirmedEmail, sendOrderStatusEmail } from "../services/email.js";
import { emitOrderUpdated, emitAdminNotification } from "../socket/index.js";
import type { IUser } from "../models/User.js";

const USER_CANCELLABLE: OrderStatus[] = ["pending", "confirmed"];
const ADMIN_SETTABLE: OrderStatus[] = ["shipped", "delivered", "cancelled"];
const REFUNDABLE_STATUSES: OrderStatus[] = ["confirmed", "shipped", "delivered"];

const DELIVERY_DAYS: Record<string, { min: number; max: number }> = {
  standard: { min: 5, max: 7 },
  express: { min: 2, max: 3 },
};

export async function create(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const body = req.body as {
      address?: unknown;
      deliveryOption?: { id: string; label: string; price: number; days: string };
      items?: Array<{ id: string; slug: string; name: string; price: number; quantity: number }>;
      subtotal?: number;
      tax?: number;
      deliveryFee?: number;
      discount?: number;
      total?: number;
      couponCode?: string;
    };

    const address = body.address as IOrderAddress;
    const deliveryOption = body.deliveryOption;
    const items = body.items;
    const subtotal = Number(body.subtotal);
    const tax = Number(body.tax);
    const deliveryFee = Number(body.deliveryFee);
    const discount = Number(body.discount) || 0;
    const total = Number(body.total);

    if (
      !address?.name ||
      !address?.phone ||
      !address?.line1 ||
      !address?.city ||
      !address?.state ||
      !address?.pincode ||
      !deliveryOption?.id ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !Number.isFinite(subtotal) ||
      !Number.isFinite(tax) ||
      !Number.isFinite(deliveryFee) ||
      !Number.isFinite(total)
    ) {
      res.status(400).json({ error: "Invalid order payload" });
      return;
    }

    const order = await Order.create({
      userId: user._id,
      status: "pending",
      address: {
        name: address.name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
      deliveryOption: {
        id: deliveryOption.id,
        label: deliveryOption.label,
        price: deliveryOption.price,
        days: deliveryOption.days,
      },
      items: items.map((i) => ({
        productId: i.id,
        slug: i.slug,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
      subtotal,
      tax,
      deliveryFee,
      discount,
      total,
      couponCode: body.couponCode || undefined,
    });

    const totalPaise = Math.round(total * 100);
    const rzOrder = await createRazorpayOrder(totalPaise);
    order.razorpayOrderId = rzOrder.id;
    await order.save();

    emitAdminNotification("order:new", {
      orderId: order._id.toString(),
      total: order.total,
      status: order.status,
      createdAt: order.createdAt,
    });

    res.status(201).json({
      orderId: order._id.toString(),
      razorpayOrderId: rzOrder.id,
      amount: rzOrder.amount,
      currency: rzOrder.currency,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create order" });
  }
}

export async function confirm(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const orderId = req.params.id;
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body as {
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      razorpaySignature?: string;
    };

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: "Payment details required" });
      return;
    }

    const order = await Order.findOne({ _id: orderId, userId: user._id });
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    if (order.status !== "pending") {
      res.json({ orderId: order._id.toString() });
      return;
    }

    const valid = verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    if (!valid) {
      res.status(400).json({ error: "Invalid payment signature" });
      return;
    }

    const rzOrder = await fetchRazorpayOrder(razorpayOrderId);
    const expectedPaise = Math.round(order.total * 100);
    if (rzOrder && rzOrder.amount !== expectedPaise) {
      res.status(400).json({ error: "Payment amount mismatch" });
      return;
    }

    const range = DELIVERY_DAYS[order.deliveryOption.id] ?? DELIVERY_DAYS.standard;
    const estimated = new Date();
    estimated.setDate(estimated.getDate() + range.max);

    order.status = "confirmed";
    order.razorpayPaymentId = razorpayPaymentId;
    order.estimatedDelivery = estimated;
    await order.save();

    if (order.couponCode && !order.couponUsageRecorded) {
      await Coupon.findOneAndUpdate(
        { code: order.couponCode.toUpperCase() },
        { $inc: { usedCount: 1 } }
      );
      order.couponUsageRecorded = true;
      await order.save();
    }

    sendOrderConfirmedEmail(order, user.email, user.name).catch(() => {});

    const id = order._id.toString();
    emitOrderUpdated(id, { orderId: id, status: order.status, estimatedDelivery: order.estimatedDelivery });
    emitAdminNotification("order:updated", { orderId: id, status: order.status });

    res.json({ orderId: id });
  } catch (err) {
    res.status(500).json({ error: "Failed to confirm order" });
  }
}

export async function list(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      Order.find({ userId: user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Order.countDocuments({ userId: user._id }),
    ]);
    res.json({
      items: orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
}

export async function getById(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const order = await Order.findOne({ _id: req.params.id, userId: user._id }).lean();
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch order" });
  }
}

export async function updateStatus(req: Request, res: Response): Promise<void | Response> {
  try {
    const user = req.user as IUser;
    const isAdmin = user.role === "admin";
    const orderId = req.params.id;
    const status = (req.body as { status?: string })?.status as OrderStatus | undefined;

    if (!status || !["pending", "confirmed", "failed", "shipped", "delivered", "cancelled", "refunded"].includes(status)) {
      res.status(400).json({ error: "Valid status required: pending, confirmed, failed, shipped, delivered, cancelled, refunded" });
      return;
    }

    const order = await Order.findOne({ _id: orderId });
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const isOwnOrder = order.userId.toString() === user._id.toString();

    if (isAdmin) {
      if (ADMIN_SETTABLE.includes(status) || status === "confirmed" || status === "failed" || status === "refunded") {
        order.status = status;
        await order.save();
        if (status === "shipped" || status === "delivered" || status === "cancelled") {
          const orderUser = await User.findById(order.userId).select("email name").lean();
          if (orderUser?.email) {
            sendOrderStatusEmail(order, orderUser.email, orderUser.name, status).catch(() => {});
          }
        }
        const orderId = order._id.toString();
        emitOrderUpdated(orderId, { orderId, status: order.status });
        emitAdminNotification("order:updated", { orderId, status: order.status });
        return res.json({ orderId, status: order.status });
      }
    }

    if (isOwnOrder && status === "cancelled" && USER_CANCELLABLE.includes(order.status)) {
      order.status = "cancelled";
      await order.save();
      sendOrderStatusEmail(order, user.email, user.name, "cancelled").catch(() => {});
      const orderId = order._id.toString();
      emitOrderUpdated(orderId, { orderId, status: order.status });
      emitAdminNotification("order:updated", { orderId, status: order.status });
      return res.json({ orderId, status: order.status });
    }

    res.status(403).json({ error: "Cannot update order status" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update order status" });
  }
}

export async function refundOrder(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    if (user.role !== "admin") {
      res.status(403).json({ error: "Admin only" });
      return;
    }
    const orderId = req.params.id;
    const order = await Order.findOne({ _id: orderId });
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    if (!REFUNDABLE_STATUSES.includes(order.status)) {
      res.status(400).json({ error: "Order cannot be refunded in current status" });
      return;
    }
    if (order.razorpayPaymentId) {
      const amountPaise = Math.round(order.total * 100);
      const refund = await createRefund(order.razorpayPaymentId, amountPaise);
      if (!refund) {
        res.status(502).json({ error: "Razorpay refund failed" });
        return;
      }
    }
    order.status = "refunded";
    await order.save();
    const id = order._id.toString();
    emitOrderUpdated(id, { orderId: id, status: order.status });
    emitAdminNotification("order:updated", { orderId: id, status: order.status });
    res.json({ orderId: id, status: order.status });
  } catch (err) {
    res.status(500).json({ error: "Failed to process refund" });
  }
}
