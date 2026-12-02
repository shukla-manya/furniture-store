import { type Request, type Response } from "express";
import { Cart } from "../models/Cart.js";
import { Product } from "../models/Product.js";
import type { IUser } from "../models/User.js";

const MAX_QUANTITY = 99;
const MAX_ITEMS = 100;

async function getCartEnriched(userId: string, items: { productSlug: string; quantity: number }[]) {
  const slugs = items.map((i) => i.productSlug);
  const products = await Product.find({ slug: { $in: slugs } }).lean();
  const productMap = new Map(products.map((p) => [p.slug, p]));
  return items
    .filter((i) => productMap.has(i.productSlug))
    .map((i) => {
      const p = productMap.get(i.productSlug)!;
      return {
        id: p._id.toString(),
        slug: p.slug,
        name: p.name,
        price: p.price,
        quantity: i.quantity,
        image: p.images?.[0],
      };
    });
}

export async function getCart(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const cart = await Cart.findOne({ userId: user._id }).lean();
    const items = cart?.items ?? [];
    const enriched = await getCartEnriched(user._id.toString(), items);
    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch cart" });
  }
}

export async function updateCart(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const body = req.body as { items?: Array<{ slug: string; quantity: number }> };
    const raw = Array.isArray(body.items) ? body.items : [];
    const items = raw
      .filter((i) => i && typeof i.slug === "string" && Number(i.quantity) > 0)
      .map((i) => ({ productSlug: i.slug.trim(), quantity: Math.min(99, Math.floor(Number(i.quantity))) }))
      .slice(0, 100);

    const slugs = [...new Set(items.map((i) => i.productSlug))];
    const products = await Product.find({ slug: { $in: slugs } }).select("slug").lean();
    const validSlugs = new Set(products.map((p) => p.slug));
    const validItems = items.filter((i) => validSlugs.has(i.productSlug));

    const merged = new Map<string, number>();
    for (const i of validItems) {
      merged.set(i.productSlug, Math.min(MAX_QUANTITY, (merged.get(i.productSlug) ?? 0) + i.quantity));
    }
    const finalItems = Array.from(merged.entries())
      .slice(0, MAX_ITEMS)
      .map(([productSlug, quantity]) => ({ productSlug, quantity }));

    await Cart.findOneAndUpdate(
      { userId: user._id },
      { $set: { items: finalItems } },
      { upsert: true, new: true }
    );

    const enriched = await getCartEnriched(user._id.toString(), finalItems);
    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: "Failed to update cart" });
  }
}

export async function addItem(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const slug = typeof (req.body as { slug?: string }).slug === "string" ? (req.body as { slug: string }).slug.trim() : "";
    let quantity = Number((req.body as { quantity?: number }).quantity);
    if (!slug) {
      res.status(400).json({ error: "slug is required" });
      return;
    }
    const product = await Product.findOne({ slug }).select("slug").lean();
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    quantity = Math.min(MAX_QUANTITY, Math.max(1, Number.isNaN(quantity) ? 1 : Math.floor(quantity)));

    let cart = await Cart.findOne({ userId: user._id });
    if (!cart) cart = await Cart.create({ userId: user._id, items: [] });
    const items = cart.items;
    const idx = items.findIndex((i) => i.productSlug === slug);
    if (idx >= 0) {
      items[idx].quantity = Math.min(MAX_QUANTITY, items[idx].quantity + quantity);
    } else {
      if (items.length >= MAX_ITEMS) {
        res.status(400).json({ error: "Cart is full" });
        return;
      }
      items.push({ productSlug: slug, quantity });
    }
    await cart.save();
    const enriched = await getCartEnriched(user._id.toString(), items);
    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: "Failed to add to cart" });
  }
}

export async function removeItem(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const slug = typeof req.params.slug === "string" ? req.params.slug.trim() : "";
    if (!slug) {
      res.status(400).json({ error: "slug is required" });
      return;
    }
    const cart = await Cart.findOne({ userId: user._id });
    if (!cart) {
      res.json({ items: [] });
      return;
    }
    cart.items = cart.items.filter((i) => i.productSlug !== slug);
    await cart.save();
    const enriched = await getCartEnriched(user._id.toString(), cart.items);
    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove item" });
  }
}

export async function updateItemQuantity(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const slug = typeof req.params.slug === "string" ? req.params.slug.trim() : "";
    const quantity = Number((req.body as { quantity?: number }).quantity);
    if (!slug) {
      res.status(400).json({ error: "slug is required" });
      return;
    }
    const cart = await Cart.findOne({ userId: user._id });
    if (!cart) {
      res.status(404).json({ error: "Cart not found" });
      return;
    }
    const idx = cart.items.findIndex((i) => i.productSlug === slug);
    if (idx < 0) {
      res.status(404).json({ error: "Item not in cart" });
      return;
    }
    if (Number.isNaN(quantity) || quantity < 1) {
      cart.items.splice(idx, 1);
    } else {
      cart.items[idx].quantity = Math.min(MAX_QUANTITY, Math.floor(quantity));
    }
    await cart.save();
    const enriched = await getCartEnriched(user._id.toString(), cart.items);
    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: "Failed to update quantity" });
  }
}

export async function syncCart(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const body = req.body as { items?: Array<{ slug: string; quantity: number }> };
    const raw = Array.isArray(body.items) ? body.items : [];
    const clientItems = raw
      .filter((i) => i && typeof i.slug === "string" && Number(i.quantity) > 0)
      .map((i) => ({ productSlug: i.slug.trim(), quantity: Math.min(MAX_QUANTITY, Math.floor(Number(i.quantity))) }));

    const slugs = [...new Set(clientItems.map((i) => i.productSlug))];
    const products = await Product.find({ slug: { $in: slugs } }).select("slug").lean();
    const validSlugs = new Set(products.map((p) => p.slug));
    const validClient = clientItems.filter((i) => validSlugs.has(i.productSlug));

    let cart = await Cart.findOne({ userId: user._id });
    if (!cart) cart = await Cart.create({ userId: user._id, items: [] });
    const merged = new Map<string, number>();
    for (const i of cart.items) merged.set(i.productSlug, i.quantity);
    for (const i of validClient) {
      merged.set(i.productSlug, Math.min(MAX_QUANTITY, (merged.get(i.productSlug) ?? 0) + i.quantity));
    }
    const finalItems = Array.from(merged.entries())
      .slice(0, MAX_ITEMS)
      .map(([productSlug, quantity]) => ({ productSlug, quantity }));
    cart.items = finalItems;
    await cart.save();
    const enriched = await getCartEnriched(user._id.toString(), finalItems);
    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: "Failed to sync cart" });
  }
}
