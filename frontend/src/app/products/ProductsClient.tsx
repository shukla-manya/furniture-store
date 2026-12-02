"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

export type Product = {
  _id: string;
  name: string;
  slug: string;
  price: number;
  category: string;
  rating: number;
  ratingCount: number;
  images: string[];
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

type ProductsResponse = { items: Product[]; pagination: Pagination };
type CategoriesResponse = { categories: string[] };

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popularity", label: "Popularity" },
] as const;

const RATING_OPTIONS = [4, 3, 2, 1].map((r) => ({ value: r, label: `${r}+ stars` }));

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && String(v).trim() !== "") search.set(k, String(v));
  });
  const q = search.toString();
  return q ? `?${q}` : "";
}

type ProductsClientProps = {
  initialProducts: ProductsResponse | null;
  initialCategories: string[];
  initialQuery?: string;
};

function ProductsContent({ initialProducts, initialCategories, initialQuery = "" }: ProductsClientProps) {
  const searchParams = useSearchParams();
  const [categories] = useState<string[]>(initialCategories);
  const [items, setItems] = useState<Product[]>(initialProducts?.items ?? []);
  const [pagination, setPagination] = useState<Pagination | null>(initialProducts?.pagination ?? null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState({
    page: 1,
    category: searchParams.get("category") ?? "",
    minPrice: searchParams.get("minPrice") ?? "",
    maxPrice: searchParams.get("maxPrice") ?? "",
    minRating: searchParams.get("minRating") ?? "",
    sort: (searchParams.get("sort") as "newest" | "price_asc" | "price_desc" | "popularity") ?? "newest",
  });
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchProducts = useCallback(
    async (page: number, append: boolean) => {
      const params: Record<string, string | number> = {
        page,
        limit: 12,
        sort: filters.sort,
      };
      if (filters.category) params.category = filters.category;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.minRating) params.minRating = filters.minRating;
      const q = buildQuery(params);
      const data = await api<ProductsResponse>(`/api/products${q}`);
      if (append) setItems((prev) => [...prev, ...data.items]);
      else setItems(data.items);
      setPagination(data.pagination);
      return data;
    },
    [filters.category, filters.minPrice, filters.maxPrice, filters.minRating, filters.sort]
  );

  useEffect(() => {
    const query = buildQuery({
      page: 1,
      limit: 12,
      sort: filters.sort,
      category: filters.category || undefined,
      minPrice: filters.minPrice || undefined,
      maxPrice: filters.maxPrice || undefined,
      minRating: filters.minRating || undefined,
    });
    const isSameAsInitial = query === initialQuery;
    if (!isSameAsInitial) setLoading(true);
    setFilters((f) => ({ ...f, page: 1 }));
    fetchProducts(1, false)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [filters.category, filters.minPrice, filters.maxPrice, filters.minRating, filters.sort]);

  const loadMore = useCallback(() => {
    if (!pagination?.hasMore || loadingMore) return;
    setLoadingMore(true);
    const nextPage = pagination.page + 1;
    fetchProducts(nextPage, true)
      .then(() => setFilters((f) => ({ ...f, page: nextPage })))
      .finally(() => setLoadingMore(false));
  }, [pagination, loadingMore, fetchProducts]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore]);

  const updateFilter = (key: keyof typeof filters, value: string | number) => {
    setFilters((f) => ({ ...f, [key]: value }));
    const next = new URLSearchParams(searchParams.toString());
    if (value === "" || value === undefined) next.delete(key);
    else next.set(key, String(value));
    next.delete("page");
    window.history.replaceState({}, "", `?${next.toString()}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">Products</h1>
      <p className="mt-1 text-stone-600 dark:text-stone-400">Browse and filter our furniture collection.</p>

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <div className="space-y-6 rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-900">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">Category</label>
              <select
                value={filters.category}
                onChange={(e) => updateFilter("category", e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
              >
                <option value="">All</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">Price range</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={(e) => updateFilter("minPrice", e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter("maxPrice", e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">Rating</label>
              <select
                value={filters.minRating}
                onChange={(e) => updateFilter("minRating", e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
              >
                <option value="">Any</option>
                {RATING_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilters({
                  page: 1,
                  category: "",
                  minPrice: "",
                  maxPrice: "",
                  minRating: "",
                  sort: filters.sort,
                });
                window.history.replaceState({}, "", "/products");
              }}
              className="w-full rounded-lg border border-stone-300 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              Clear filters
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-stone-500">
              {pagination ? `${pagination.total} product${pagination.total !== 1 ? "s" : ""}` : ""}
            </p>
            <select
              value={filters.sort}
              onChange={(e) => updateFilter("sort", e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="animate-pulse rounded-2xl border border-stone-200 bg-stone-100">
                  <div className="aspect-[4/3] bg-stone-300" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 w-3/4 bg-stone-300 rounded" />
                    <div className="h-4 w-1/2 bg-stone-300 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-stone-500">No products match your filters.</p>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => (
                  <Link
                    key={p._id}
                    href={`/products/${p.slug}`}
                    className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:shadow-lg dark:border-stone-700 dark:bg-stone-800 dark:hover:border-stone-600"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-stone-200 relative">
                      {p.images?.[0] ? (
                        <OptimizedImage
                          src={p.images[0]}
                          alt={p.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                          className="object-cover transition group-hover:scale-105"
                        />
                      ) : (
                        <div className="h-full w-full bg-stone-300" />
                      )}
                    </div>
                    <div className="p-4">
                      <h2 className="font-semibold text-stone-900 group-hover:underline dark:text-stone-100">{p.name}</h2>
                      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{p.category}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-stone-700 dark:text-stone-300">₹{(p.price / 1000).toFixed(0)}k</span>
                        <span className="text-sm text-stone-500 dark:text-stone-400">
                          ★ {p.rating.toFixed(1)} ({p.ratingCount})
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              <div ref={sentinelRef} className="flex min-h-[4rem] items-center justify-center py-8">
                {loadingMore && <span className="text-sm text-stone-500">Loading more...</span>}
                {pagination?.hasMore && !loadingMore && (
                  <button
                    type="button"
                    onClick={loadMore}
                    className="rounded-xl border border-stone-300 px-6 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
                  >
                    Load more
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductsClient(props: ProductsClientProps) {
  return <ProductsContent {...props} />;
}
