import { type Request, type Response } from "express";
import { Address } from "../models/Address.js";
import type { IUser } from "../models/User.js";

export async function list(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const addresses = await Address.find({ userId: user._id }).sort({ createdAt: 1 }).lean();
    res.json({ items: addresses });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch addresses" });
  }
}

export async function create(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const body = req.body as { label?: string; name?: string; phone?: string; line1?: string; line2?: string; city?: string; state?: string; pincode?: string };
    if (!body.name?.trim() || !body.phone?.trim() || !body.line1?.trim() || !body.city?.trim() || !body.state?.trim() || !body.pincode?.trim()) {
      res.status(400).json({ error: "Name, phone, line1, city, state and pincode required" });
      return;
    }
    const address = await Address.create({
      userId: user._id,
      label: body.label?.trim() || "Home",
      name: body.name.trim(),
      phone: body.phone.trim(),
      line1: body.line1.trim(),
      line2: body.line2?.trim(),
      city: body.city.trim(),
      state: body.state.trim(),
      pincode: body.pincode.trim(),
    });
    res.status(201).json(address);
  } catch (err) {
    res.status(500).json({ error: "Failed to create address" });
  }
}

export async function update(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const body = req.body as { label?: string; name?: string; phone?: string; line1?: string; line2?: string; city?: string; state?: string; pincode?: string };
    const address = await Address.findOne({ _id: req.params.id, userId: user._id });
    if (!address) {
      res.status(404).json({ error: "Address not found" });
      return;
    }
    if (body.label != null) address.label = body.label.trim();
    if (body.name != null) address.name = body.name.trim();
    if (body.phone != null) address.phone = body.phone.trim();
    if (body.line1 != null) address.line1 = body.line1.trim();
    if (body.line2 != null) address.line2 = body.line2.trim() || undefined;
    if (body.city != null) address.city = body.city.trim();
    if (body.state != null) address.state = body.state.trim();
    if (body.pincode != null) address.pincode = body.pincode.trim();
    await address.save();
    res.json(address);
  } catch (err) {
    res.status(500).json({ error: "Failed to update address" });
  }
}

export async function remove(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const address = await Address.findOneAndDelete({ _id: req.params.id, userId: user._id });
    if (!address) {
      res.status(404).json({ error: "Address not found" });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete address" });
  }
}
