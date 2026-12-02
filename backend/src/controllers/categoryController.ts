import { type Request, type Response } from "express";
import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";

function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export async function listCategories(_req: Request, res: Response): Promise<void> {
  try {
    const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
}

export async function getCategoryBySlug(req: Request, res: Response): Promise<void> {
  try {
    const category = await Category.findOne({ slug: req.params.slug }).lean();
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }
    res.json(category);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch category" });
  }
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const description = typeof req.body.description === "string" ? req.body.description.trim() : undefined;
    const order = typeof req.body.order === "number" ? req.body.order : Number(req.body.order);
    if (!name) {
      res.status(400).json({ error: "name is required" });
      return;
    }
    const slug = slugify(req.body.slug as string) || slugify(name);
    const existing = await Category.findOne({ slug });
    if (existing) {
      res.status(409).json({ error: "Category with this slug already exists" });
      return;
    }
    const category = await Category.create({
      name,
      slug,
      description,
      order: Number.isNaN(order) ? 0 : order,
    });
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ error: "Failed to create category" });
  }
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid category id" });
      return;
    }
    const category = await Category.findById(id);
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }
    const name = typeof req.body.name === "string" ? req.body.name.trim() : undefined;
    const description = typeof req.body.description === "string" ? req.body.description.trim() : undefined;
    const order = req.body.order !== undefined ? Number(req.body.order) : undefined;
    if (name !== undefined) category.name = name;
    if (req.body.slug !== undefined) {
      const slug = slugify(String(req.body.slug)) || slugify(category.name);
      const existing = await Category.findOne({ slug, _id: { $ne: id } });
      if (existing) {
        res.status(409).json({ error: "Category with this slug already exists" });
        return;
      }
      category.slug = slug;
    }
    if (description !== undefined) category.description = description;
    if (order !== undefined && !Number.isNaN(order)) category.order = order;
    await category.save();
    res.json(category);
  } catch (err) {
    res.status(500).json({ error: "Failed to update category" });
  }
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid category id" });
      return;
    }
    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }
    await Product.updateMany({ category: category.slug }, { $set: { category: "" } });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: "Failed to delete category" });
  }
}
