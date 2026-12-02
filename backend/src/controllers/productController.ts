import { type Request, type Response } from "express";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { Category } from "../models/Category.js";
import {
  isElasticsearchConfigured,
  searchProducts as searchProductsES,
  autocompleteProducts as autocompleteES,
  indexProduct,
  removeProductFromIndex,
} from "../services/searchService.js";

export type SortOption = "price_asc" | "price_desc" | "popularity" | "newest";

const SORT_MAP: Record<SortOption, Record<string, 1 | -1>> = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  popularity: { ratingCount: -1, rating: -1 },
  newest: { createdAt: -1 },
};

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popularity", label: "Popularity" },
];

export async function listProducts(req: Request, res: Response): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;
    const minPrice = req.query.minPrice != null ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice != null ? Number(req.query.maxPrice) : undefined;
    const categoryParam = req.query.category;
    const categoriesFilter =
      typeof categoryParam === "string"
        ? categoryParam.split(",").map((c) => c.trim()).filter(Boolean)
        : Array.isArray(categoryParam)
          ? (categoryParam as string[]).map((c) => String(c).trim()).filter(Boolean)
          : undefined;
    const minRating = req.query.minRating != null ? Number(req.query.minRating) : undefined;
    const sort = (req.query.sort as SortOption) || "newest";
    const sortObj = SORT_MAP[sort] ?? SORT_MAP.newest;

    const filter: Record<string, unknown> = {};
    const priceCond: { $gte?: number; $lte?: number } = {};
    if (minPrice != null && !Number.isNaN(minPrice)) priceCond.$gte = minPrice;
    if (maxPrice != null && !Number.isNaN(maxPrice)) priceCond.$lte = maxPrice;
    if (Object.keys(priceCond).length) filter.price = priceCond;
    if (categoriesFilter?.length) filter.category = categoriesFilter.length === 1 ? categoriesFilter[0] : { $in: categoriesFilter };
    if (minRating != null && !Number.isNaN(minRating)) filter.rating = { $gte: minRating };

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
}

export async function getCategories(_req: Request, res: Response): Promise<void> {
  try {
    const list = await Category.find().sort({ order: 1, name: 1 }).select("slug name").lean();
    // Return names so filter matches Product.category (products store category by name, e.g. "Storage")
    const categories =
      list.length > 0 ? list.map((c) => c.name) : await Product.distinct("category").then((a) => a.sort());
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
}

export async function getFilterOptions(_req: Request, res: Response): Promise<void> {
  try {
    const [categoryList, priceRange] = await Promise.all([
      Category.find().sort({ order: 1, name: 1 }).select("slug name").lean(),
      Product.aggregate<{ min: number; max: number }>([
        { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } },
      ]).then((r) => (r[0] ? { min: r[0].min, max: r[0].max } : { min: 0, max: 0 })),
    ]);
    const categories =
      categoryList.length > 0
        ? categoryList.map((c) => ({ slug: c.slug, name: c.name }))
        : (await Product.distinct("category")).sort().map((slug) => ({ slug, name: slug }));
    res.json({
      categories,
      priceRange,
      sortOptions: SORT_OPTIONS,
      ratingOptions: [0, 1, 2, 3, 4, 5],
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch filter options" });
  }
}

export async function searchProducts(req: Request, res: Response): Promise<void> {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    if (!q) {
      res.json({ items: [], pagination: { total: 0, limit } });
      return;
    }
    if (isElasticsearchConfigured()) {
      const hits = await searchProductsES(q, limit);
      const ids = hits.map((h) => h._id).filter(Boolean);
      const byId = ids.length
        ? (await Product.find({ _id: { $in: ids } }).lean()).reduce(
            (acc, p) => {
              acc[String(p._id)] = p;
              return acc;
            },
            {} as Record<string, { _id: unknown }>
          )
        : {};
      const items = ids.map((id) => byId[id]).filter(Boolean);
      res.json({ items, pagination: { total: items.length, limit } });
      return;
    }
    const items = await Product.find(
      { $text: { $search: q } },
      { score: { $meta: "textScore" } }
    )
      .sort({ score: { $meta: "textScore" } })
      .limit(limit)
      .lean();
    res.json({ items, pagination: { total: items.length, limit } });
  } catch (err) {
    res.status(500).json({ error: "Failed to search products" });
  }
}

export async function autocomplete(req: Request, res: Response): Promise<void> {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
    if (!q) {
      res.json({ suggestions: [] });
      return;
    }
    if (isElasticsearchConfigured()) {
      const suggestions = await autocompleteES(q, limit);
      res.json({ suggestions });
      return;
    }
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${escaped}`, "i");
    const docs = await Product.find({
      $or: [{ name: re }, { category: re }],
    })
      .limit(limit)
      .select("name slug category")
      .lean();
    const suggestions = docs.map((d) => ({
      text: d.name,
      slug: d.slug,
      category: d.category,
    }));
    res.json({ suggestions });
  } catch (err) {
    res.status(500).json({ error: "Failed to get autocomplete" });
  }
}

export async function getRelatedProducts(req: Request, res: Response): Promise<void> {
  try {
    const slug = typeof req.query.slug === "string" ? req.query.slug.trim() : "";
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));
    if (!slug) {
      res.json({ items: [] });
      return;
    }
    const current = await Product.findOne({ slug }).select("category").lean();
    if (!current) {
      res.json({ items: [] });
      return;
    }
    const items = await Product.find({ category: current.category, slug: { $ne: slug } })
      .sort({ rating: -1, ratingCount: -1 })
      .limit(limit)
      .lean();
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch related products" });
  }
}

export async function getRecentlyViewed(req: Request, res: Response): Promise<void> {
  try {
    const slugsParam = typeof req.query.slugs === "string" ? req.query.slugs : "";
    const slugs = slugsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    if (slugs.length === 0) {
      res.json({ items: [] });
      return;
    }
    const products = await Product.find({ slug: { $in: slugs } }).lean();
    const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
    const items = slugs.map((s) => bySlug[s]).filter(Boolean);
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch recently viewed" });
  }
}

export async function getBySlug(req: Request, res: Response): Promise<void> {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).lean();
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
}

function parseProductBody(body: Record<string, unknown>) {
  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase().replace(/\s+/g, "-") : undefined;
  const description = typeof body.description === "string" ? body.description.trim() : undefined;
  const price = typeof body.price === "number" ? body.price : Number(body.price);
  const category = typeof body.category === "string" ? body.category.trim() : undefined;
  const stock = typeof body.stock === "number" ? body.stock : Number(body.stock);
  const images = Array.isArray(body.images)
    ? (body.images as unknown[]).filter((u): u is string => typeof u === "string")
    : undefined;
  return { name, slug, description, price, category, stock, images };
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  try {
    const { name, slug, description, price, category, stock, images } = parseProductBody(req.body as Record<string, unknown>);
    if (!name || !slug) {
      res.status(400).json({ error: "name and slug are required" });
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      res.status(400).json({ error: "price must be a non-negative number" });
      return;
    }
    if (!category) {
      res.status(400).json({ error: "category is required" });
      return;
    }
    const existing = await Product.findOne({ slug });
    if (existing) {
      res.status(409).json({ error: "Product with this slug already exists" });
      return;
    }
    const product = await Product.create({
      name,
      slug,
      description: description ?? "",
      price,
      category,
      stock: Number.isNaN(stock) || stock < 0 ? 0 : Math.floor(stock),
      images: images ?? [],
    });
    await indexProduct({
      _id: String(product._id),
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      price: product.price,
      rating: product.rating,
      ratingCount: product.ratingCount,
      images: product.images ?? [],
      stock: product.stock,
      createdAt: product.createdAt,
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: "Failed to create product" });
  }
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }
    const product = await Product.findById(id);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    const { name, slug, description, price, category, stock, images } = parseProductBody(req.body as Record<string, unknown>);
    if (name !== undefined) product.name = name;
    if (slug !== undefined) {
      const existing = await Product.findOne({ slug, _id: { $ne: id } });
      if (existing) {
        res.status(409).json({ error: "Product with this slug already exists" });
        return;
      }
      product.slug = slug;
    }
    if (description !== undefined) product.description = description;
    if (price !== undefined) {
      if (Number.isNaN(price) || price < 0) {
        res.status(400).json({ error: "price must be a non-negative number" });
        return;
      }
      product.price = price;
    }
    if (category !== undefined) product.category = category;
    if (stock !== undefined) product.stock = Math.max(0, Math.floor(Number(stock)));
    if (images !== undefined) product.images = images;
    await product.save();
    await indexProduct({
      _id: String(product._id),
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      price: product.price,
      rating: product.rating,
      ratingCount: product.ratingCount,
      images: product.images ?? [],
      stock: product.stock,
      createdAt: product.createdAt,
    });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: "Failed to update product" });
  }
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    await removeProductFromIndex(id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: "Failed to delete product" });
  }
}

export async function updateStock(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }
    const raw = req.body?.stock;
    const stock = typeof raw === "number" ? raw : Number(raw);
    if (Number.isNaN(stock) || stock < 0) {
      res.status(400).json({ error: "stock must be a non-negative number" });
      return;
    }
    const product = await Product.findByIdAndUpdate(id, { stock: Math.floor(stock) }, { new: true });
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: "Failed to update stock" });
  }
}
