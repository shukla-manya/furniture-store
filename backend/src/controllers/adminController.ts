import { type Request, type Response } from "express";
import { Order } from "../models/Order.js";
import { User, type IUser } from "../models/User.js";
import { Coupon } from "../models/Coupon.js";

export async function listOrders(req: Request, res: Response): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const status = typeof req.query.status === "string" ? req.query.status.trim() : undefined;
    const filter = status ? { status } : {};
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Order.countDocuments(filter),
    ]);
    const userIds = [...new Set(items.map((o) => o.userId?.toString()).filter(Boolean))];
    const users = await User.find({ _id: { $in: userIds } }).select("email name").lean();
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const orders = items.map((o) => ({
      ...o,
      userEmail: o.userId ? userMap.get(o.userId.toString())?.email : undefined,
      userName: o.userId ? userMap.get(o.userId.toString())?.name : undefined,
    }));
    res.json({
      items: orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to list orders" });
  }
}

export async function getOrderById(req: Request, res: Response): Promise<void> {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    const user = await User.findById(order.userId).select("email name").lean();
    res.json({
      ...order,
      userEmail: user?.email,
      userName: user?.name,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch order" });
  }
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      User.find({})
        .select("email name role isBlocked createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(),
    ]);
    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to list users" });
  }
}

export async function updateUserBlock(req: Request, res: Response): Promise<void> {
  try {
    const admin = req.user as IUser;
    const userId = req.params.id;
    const blocked = (req.body as { blocked?: boolean }).blocked;
    if (typeof blocked !== "boolean") {
      res.status(400).json({ error: "blocked (boolean) required" });
      return;
    }
    if (userId === admin._id.toString()) {
      res.status(400).json({ error: "Cannot block yourself" });
      return;
    }
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { isBlocked: blocked } },
      { new: true }
    ).select("email name role isBlocked");
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ user: { id: user._id, email: user.email, name: user.name, role: user.role, isBlocked: user.isBlocked } });
  } catch (err) {
    res.status(500).json({ error: "Failed to update user" });
  }
}

export async function listCoupons(_req: Request, res: Response): Promise<void> {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    res.json({ items: coupons });
  } catch (err) {
    res.status(500).json({ error: "Failed to list coupons" });
  }
}

const PAYMENT_SUCCESS_STATUSES = ["confirmed", "shipped", "delivered"] as const;

export async function getDashboard(_req: Request, res: Response): Promise<void> {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalSalesResult,
      totalUsers,
      totalOrders,
      ordersByStatusResult,
      revenueByDayResult,
      ordersCountByDayResult,
    ] = await Promise.all([
      Order.aggregate<{ total: number }>([
        { $match: { status: { $in: PAYMENT_SUCCESS_STATUSES } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      User.countDocuments(),
      Order.countDocuments(),
      Order.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Order.aggregate<{ _id: string; revenue: number; count: number }>([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
            status: { $in: PAYMENT_SUCCESS_STATUSES },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$total" },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const totalSales = totalSalesResult[0]?.total ?? 0;
    const ordersByStatus: Record<string, number> = {};
    for (const row of ordersByStatusResult) {
      ordersByStatus[row._id] = row.count;
    }

    const revenueByDay = revenueByDayResult.map((r) => ({ date: r._id, revenue: r.revenue, orders: r.count }));
    const ordersByDay = ordersCountByDayResult.map((r) => ({ date: r._id, count: r.count }));

    res.json({
      totalSales: Math.round(totalSales * 100) / 100,
      totalUsers,
      totalOrders,
      ordersByStatus: {
        pending: ordersByStatus.pending ?? 0,
        confirmed: ordersByStatus.confirmed ?? 0,
        shipped: ordersByStatus.shipped ?? 0,
        delivered: ordersByStatus.delivered ?? 0,
        cancelled: ordersByStatus.cancelled ?? 0,
        failed: ordersByStatus.failed ?? 0,
        refunded: ordersByStatus.refunded ?? 0,
      },
      revenueByDay,
      ordersByDay,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load dashboard" });
  }
}
