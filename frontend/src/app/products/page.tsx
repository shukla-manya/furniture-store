import { Suspense } from "react";
import { serverFetch } from "@/lib/serverApi";
import { ProductsClient, type Product, type Pagination } from "./ProductsClient";

type ProductsResponse = { items: Product[]; pagination: Pagination };
type CategoriesResponse = { categories: string[] };

const PRODUCTS_REVALIDATE = 60;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const category = typeof params?.category === "string" ? params.category : "";
  const sort = typeof params?.sort === "string" ? params.sort : "newest";
  const minPrice = typeof params?.minPrice === "string" ? params.minPrice : "";
  const maxPrice = typeof params?.maxPrice === "string" ? params.maxPrice : "";
  const minRating = typeof params?.minRating === "string" ? params.minRating : "";
  const query = [
    "page=1",
    "limit=12",
    `sort=${sort}`,
    category ? `category=${encodeURIComponent(category)}` : "",
    minPrice ? `minPrice=${encodeURIComponent(minPrice)}` : "",
    maxPrice ? `maxPrice=${encodeURIComponent(maxPrice)}` : "",
    minRating ? `minRating=${encodeURIComponent(minRating)}` : "",
  ]
    .filter(Boolean)
    .join("&");
  const initialQuery = query ? `?${query}` : "?page=1&limit=12&sort=newest";

  let initialProducts: ProductsResponse | null = null;
  let initialCategories: string[] = [];
  try {
    const [productsRes, catRes] = await Promise.all([
      serverFetch<ProductsResponse>(`/api/products${initialQuery}`, { revalidate: PRODUCTS_REVALIDATE }),
      serverFetch<CategoriesResponse>("/api/products/categories", { revalidate: PRODUCTS_REVALIDATE }),
    ]);
    initialProducts = productsRes;
    initialCategories = catRes.categories ?? [];
  } catch {
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8">
          <div className="h-8 w-48 animate-pulse rounded bg-stone-200" />
          <div className="mt-8 h-64 animate-pulse rounded-2xl bg-stone-100" />
        </div>
      }
    >
      <ProductsClient
        initialProducts={initialProducts}
        initialCategories={initialCategories}
        initialQuery={initialQuery}
      />
    </Suspense>
  );
}
