import { type Request, type Response } from "express";
import { Coupon } from "../models/Coupon.js";

export async function createCoupon(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as {
      code?: string;
      type?: "percent" | "fixed";
      value?: number;
      minOrder?: number;
      validFrom?: string | Date;
      validTo?: string | Date;
      maxUses?: number;
    };
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (!code) {
      res.status(400).json({ error: "Coupon code is required" });
      return;
    }
    const type = body.type === "percent" || body.type === "fixed" ? body.type : undefined;
    if (!type) {
      res.status(400).json({ error: "type must be 'percent' or 'fixed'" });
      return;
    }
    const value = Number(body.value);
    if (Number.isNaN(value) || value <= 0) {
      res.status(400).json({ error: "value must be a positive number" });
      return;
    }
    if (type === "percent" && (value > 100 || value < 1)) {
      res.status(400).json({ error: "percent value must be between 1 and 100" });
      return;
    }
    const minOrder = body.minOrder != null ? Number(body.minOrder) : undefined;
    const validFrom = body.validFrom != null ? new Date(body.validFrom) : undefined;
    const validTo = body.validTo != null ? new Date(body.validTo) : undefined;
    const maxUses = body.maxUses != null ? Math.max(0, Math.floor(Number(body.maxUses))) : undefined;
    if (validFrom != null && Number.isNaN(validFrom.getTime())) {
      res.status(400).json({ error: "validFrom must be a valid date" });
      return;
    }
    if (validTo != null && Number.isNaN(validTo.getTime())) {
      res.status(400).json({ error: "validTo must be a valid date" });
      return;
    }
    if (validFrom != null && validTo != null && validFrom >= validTo) {
      res.status(400).json({ error: "validTo must be after validFrom" });
      return;
    }
    const existing = await Coupon.findOne({ code });
    if (existing) {
      res.status(409).json({ error: "Coupon code already exists" });
      return;
    }
    const coupon = await Coupon.create({
      code,
      type,
      value,
      minOrder: minOrder != null && !Number.isNaN(minOrder) ? minOrder : undefined,
      validFrom: validFrom != null && !Number.isNaN(validFrom.getTime()) ? validFrom : undefined,
      validTo: validTo != null && !Number.isNaN(validTo.getTime()) ? validTo : undefined,
      maxUses,
    });
    res.status(201).json({
      id: coupon._id.toString(),
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrder: coupon.minOrder,
      validFrom: coupon.validFrom,
      validTo: coupon.validTo,
      maxUses: coupon.maxUses,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create coupon" });
  }
}

export async function validateCoupon(req: Request, res: Response): Promise<void> {
  try {
    const code = (req.body?.code ?? req.query?.code) as string | undefined;
    const subtotal = Number(req.body?.subtotal ?? req.query?.subtotal ?? 0);

    if (!code || typeof code !== "string") {
      res.status(400).json({ valid: false, message: "Coupon code required" });
      return;
    }

    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (!coupon) {
      res.json({ valid: false, message: "Invalid coupon code" });
      return;
    }

    const now = new Date();
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      res.json({ valid: false, message: "Coupon not yet valid" });
      return;
    }
    if (coupon.validTo && now > new Date(coupon.validTo)) {
      res.json({ valid: false, message: "Coupon has expired" });
      return;
    }
    if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
      res.json({ valid: false, message: "Coupon limit reached" });
      return;
    }
    if (coupon.minOrder != null && subtotal < coupon.minOrder) {
      res.json({
        valid: false,
        message: `Minimum order of ₹${(coupon.minOrder / 100).toFixed(0)} required`,
      });
      return;
    }

    let discount =
      coupon.type === "percent"
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.min(coupon.value, subtotal);

    res.json({
      valid: true,
      code: coupon.code,
      discount,
      type: coupon.type,
      value: coupon.value,
    });
  } catch (err) {
    res.status(500).json({ valid: false, message: "Validation failed" });
  }
}
