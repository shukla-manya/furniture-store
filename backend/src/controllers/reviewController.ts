import { type Request, type Response } from "express";
import { Review } from "../models/Review.js";
import { Product } from "../models/Product.js";
import type { IUser } from "../models/User.js";

export async function listReviews(req: Request, res: Response): Promise<void> {
  try {
    const slug = req.params.slug;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find({ productSlug: slug })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments({ productSlug: slug }),
    ]);

    res.json({
      items: reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
}

export async function addReview(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const slug = req.params.slug;
    const { rating, comment } = req.body as { rating?: number; comment?: string };

    if (rating == null || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Rating must be between 1 and 5" });
      return;
    }

    const product = await Product.findOne({ slug });
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const existing = await Review.findOne({ productSlug: slug, userId: user._id });
    if (existing) {
      res.status(409).json({ error: "You have already reviewed this product" });
      return;
    }

    await Review.create({
      productSlug: slug,
      userId: user._id,
      userName: user.name,
      rating: Math.round(rating),
      comment: typeof comment === "string" ? comment.trim().slice(0, 1000) : undefined,
    });

    await refreshProductRating(slug);

    res.status(201).json({ message: "Review added" });
  } catch (err) {
    res.status(500).json({ error: "Failed to add review" });
  }
}

async function refreshProductRating(productSlug: string): Promise<void> {
  const stats = await Review.aggregate<{ avg: number; count: number }>([
    { $match: { productSlug } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const avg = stats[0]?.avg ?? 0;
  const count = stats[0]?.count ?? 0;
  await Product.updateOne(
    { slug: productSlug },
    { $set: { rating: Math.round(avg * 10) / 10, ratingCount: count } }
  );
}

export async function updateReview(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const slug = req.params.slug;
    const { rating, comment } = req.body as { rating?: number; comment?: string };

    const product = await Product.findOne({ slug }).select("slug").lean();
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const review = await Review.findOne({ productSlug: slug, userId: user._id });
    if (!review) {
      res.status(404).json({ error: "Review not found" });
      return;
    }

    if (rating != null) {
      const r = Math.round(Number(rating));
      if (r < 1 || r > 5) {
        res.status(400).json({ error: "Rating must be between 1 and 5" });
        return;
      }
      review.rating = r;
    }
    if (comment !== undefined) review.comment = typeof comment === "string" ? comment.trim().slice(0, 1000) : undefined;
    await review.save();
    await refreshProductRating(slug);

    res.json({ message: "Review updated" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update review" });
  }
}

export async function deleteReview(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const slug = req.params.slug;

    const product = await Product.findOne({ slug }).select("slug").lean();
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const result = await Review.findOneAndDelete({ productSlug: slug, userId: user._id });
    if (!result) {
      res.status(404).json({ error: "Review not found" });
      return;
    }
    await refreshProductRating(slug);

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: "Failed to delete review" });
  }
}
