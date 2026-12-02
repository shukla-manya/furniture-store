"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { ImageCarousel } from "@/components/product/ImageCarousel";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

export type Product = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  category: string;
  rating: number;
  ratingCount: number;
  images: string[];
  stock: number;
};

type Review = {
  _id: string;
  userName: string;
  rating: number;
  comment?: string;
  createdAt: string;
};

type ReviewsResponse = { items: Review[]; pagination: { total: number } };

const RECENTLY_VIEWED_KEY = "recently-viewed-slugs";
const RECENTLY_VIEWED_MAX = 20;

function pushRecentlyViewed(slug: string) {
  if (typeof window === "undefined" || !slug) return;
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = [slug, ...list.filter((s) => s !== slug)].slice(0, RECENTLY_VIEWED_MAX);
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
  } catch {
  }
}

function getRecentlyViewedSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list;
  } catch {
    return [];
  }
}

type ProductDetailClientProps = {
  initialProduct: Product | null;
  slug: string;
};

export function ProductDetailClient({ initialProduct, slug }: ProductDetailClientProps) {
  const token = useAuthStore((s) => s.token);
  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsTotal, setReviewsTotal] = useState(0);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);

  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const isInWishlist = useWishlistStore((s) => s.has);

  useEffect(() => {
    if (!slug) return;
    // Use server data when it matches this slug so we don't depend on a second request that might fail
    if (initialProduct?.slug === slug) {
      setProduct(initialProduct);
      setError("");
      setLoading(false);
      pushRecentlyViewed(slug);
      return;
    }
    setLoading(true);
    setError("");
    api<Product>(`/api/products/${encodeURIComponent(slug)}`)
      .then((p) => {
        setProduct(p);
        setError("");
        pushRecentlyViewed(p.slug);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Not found"))
      .finally(() => setLoading(false));
  }, [slug, initialProduct]);

  useEffect(() => {
    if (!slug) return;
    api<{ items: Product[] }>(`/api/products/related?slug=${encodeURIComponent(slug)}&limit=8`)
      .then((data) => setRelatedProducts(data.items ?? []))
      .catch(() => setRelatedProducts([]));
  }, [slug]);

  useEffect(() => {
    const slugs = getRecentlyViewedSlugs().filter((s) => s !== slug);
    if (slugs.length === 0) {
      setRecentlyViewed([]);
      return;
    }
    api<{ items: Product[] }>(
      `/api/products/recently-viewed?slugs=${encodeURIComponent(slugs.slice(0, 8).join(","))}`
    )
      .then((data) => setRecentlyViewed(data.items ?? []))
      .catch(() => setRecentlyViewed([]));
  }, [slug, product]);

  useEffect(() => {
    if (!slug) return;
    api<ReviewsResponse>(`/api/products/${slug}/reviews?limit=20`)
      .then((data) => {
        setReviews(data.items);
        setReviewsTotal(data.pagination?.total ?? data.items.length);
      })
      .catch(() => {});
  }, [slug, reviewSuccess]);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!slug || !token) return;
    setSubmittingReview(true);
    try {
      await api(`/api/products/${slug}/reviews`, {
        method: "POST",
        token,
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      setReviewComment("");
      setReviewRating(5);
      setReviewSuccess((v) => !v);
      if (product) {
        const updated = await api<Product>(`/api/products/${slug}`);
        setProduct(updated);
      }
    } catch {
    } finally {
      setSubmittingReview(false);
    }
  }

  function handleAddToCart() {
    if (!product || product.stock < 1) return;
    const qty = Math.min(quantity, product.stock);
    addItem(
      {
        id: product._id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.images?.[0] ?? "",
      },
      qty
    );
  }

  function handleWishlist() {
    if (!product) return;
    toggleWishlist({
      id: product._id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images?.[0] ?? "",
    });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="animate-pulse rounded-2xl border border-stone-200 bg-stone-100 dark:border-stone-700 dark:bg-stone-800">
          <div className="aspect-[4/3] bg-stone-300 dark:bg-stone-700" />
          <div className="p-6 space-y-4">
            <div className="h-8 w-2/3 bg-stone-300 rounded" />
            <div className="h-4 w-1/2 bg-stone-300 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-stone-600 dark:text-stone-400">{error || "Product not found."}</p>
        <p className="mt-2 text-sm text-stone-500 dark:text-stone-500">
          Ensure the backend is running (port 4000) and you’ve run <code className="rounded bg-stone-200 px-1 dark:bg-stone-700">npm run seed:products</code> in the backend folder.
        </p>
        <Link href="/products" className="mt-6 inline-block font-medium text-stone-900 hover:underline dark:text-stone-100">
          Back to products
        </Link>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const wishlisted = isInWishlist(product._id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/products" className="text-sm text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100">
        ← Back to products
      </Link>

      <div className="mt-6 flex flex-col gap-8 lg:flex-row">
        <div className="w-full shrink-0 lg:max-w-lg">
          <ImageCarousel images={product.images ?? []} alt={product.name} />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">{product.name}</h1>
          <p className="mt-2 text-stone-500 dark:text-stone-400">{product.category}</p>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-xl font-semibold text-stone-900 dark:text-stone-100">
              ₹{(product.price / 1000).toFixed(0)}k
            </span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-sm font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
              ★ {product.rating.toFixed(1)} ({product.ratingCount} reviews)
            </span>
          </div>

          <div className="mt-4">
            {inStock ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {product.stock <= 5 ? `Only ${product.stock} left` : "In stock"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500">
                <span className="h-2 w-2 rounded-full bg-stone-400" />
                Out of stock
              </span>
            )}
          </div>

          {product.description && (
            <p className="mt-6 text-stone-700 dark:text-stone-300">{product.description}</p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-lg border border-stone-300">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-stone-600 hover:bg-stone-100"
                disabled={quantity <= 1}
              >
                −
              </button>
              <span className="w-12 text-center text-sm font-medium">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => (inStock ? Math.min(product.stock, q + 1) : q))}
                className="px-3 py-2 text-stone-600 hover:bg-stone-100"
                disabled={!inStock || quantity >= product.stock}
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!inStock}
              className="rounded-xl bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              Add to cart
            </button>
            <button
              type="button"
              onClick={handleWishlist}
              className="rounded-xl border border-stone-300 px-6 py-3 font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
              title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              {wishlisted ? (
                <span className="flex items-center gap-2">
                  <svg className="h-5 w-5 fill-red-500 text-red-500" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                  Saved
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  Wishlist
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-stone-200 pt-12">
          <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">Related products</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {relatedProducts.map((p) => (
              <li key={p._id}>
                <Link
                  href={`/products/${p.slug}`}
                  className="block rounded-xl border border-stone-200 overflow-hidden hover:border-stone-400 transition-colors dark:border-stone-700 dark:hover:border-stone-600"
                >
                  <div className="aspect-square relative bg-stone-100">
                    {p.images?.[0] ? (
                      <OptimizedImage
                        src={p.images[0]}
                        alt={p.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-stone-400 text-sm">No image</div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-medium text-stone-900 truncate dark:text-stone-100">{p.name}</p>
                    <p className="text-sm text-stone-600 dark:text-stone-400">₹{(p.price / 1000).toFixed(0)}k</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="mt-12 border-t border-stone-200 pt-12">
          <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">Recently viewed</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {recentlyViewed.map((p) => (
              <li key={p._id}>
                <Link
                  href={`/products/${p.slug}`}
                  className="block rounded-xl border border-stone-200 overflow-hidden hover:border-stone-400 transition-colors dark:border-stone-700 dark:hover:border-stone-600"
                >
                  <div className="aspect-square relative bg-stone-100">
                    {p.images?.[0] ? (
                      <OptimizedImage
                        src={p.images[0]}
                        alt={p.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-stone-400 text-sm">No image</div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-medium text-stone-900 truncate dark:text-stone-100">{p.name}</p>
                    <p className="text-sm text-stone-600 dark:text-stone-400">₹{(p.price / 1000).toFixed(0)}k</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16 border-t border-stone-200 pt-12">
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">Reviews ({reviewsTotal})</h2>

        {!token && (
          <p className="mt-4 text-sm text-stone-500">
            <Link href={`/login?redirect=/products/${slug}`} className="font-medium text-stone-900 hover:underline">
              Sign in
            </Link>
            {" "}to leave a review.
          </p>
        )}
        {token && (
          <form onSubmit={handleSubmitReview} className="mt-6 rounded-2xl border border-stone-200 bg-stone-50 p-6">
            <label className="block text-sm font-medium text-stone-700">Your rating</label>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReviewRating(r)}
                  className="text-2xl leading-none"
                >
                  {r <= reviewRating ? "★" : "☆"}
                </button>
              ))}
            </div>
            <label className="mt-4 block text-sm font-medium text-stone-700">Comment (optional)</label>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              placeholder="Share your experience..."
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {submittingReview ? "Submitting..." : "Submit review"}
            </button>
          </form>
        )}

        <ul className="mt-8 space-y-6">
          {reviews.length === 0 ? (
            <li className="text-stone-500">No reviews yet. Be the first to review!</li>
          ) : (
            reviews.map((r) => (
              <li key={r._id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-stone-900">{r.userName}</span>
                  <span className="text-amber-600">★ {r.rating}</span>
                </div>
                {r.comment && <p className="mt-2 text-stone-600">{r.comment}</p>}
                <p className="mt-2 text-xs text-stone-400">
                  {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
