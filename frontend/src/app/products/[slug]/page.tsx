import { notFound } from "next/navigation";
import { serverFetch } from "@/lib/serverApi";
import { ProductDetailClient, type Product } from "./ProductDetailClient";

const PRODUCT_REVALIDATE = 60;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!slug) notFound();

  let initialProduct: Product | null = null;
  try {
    initialProduct = await serverFetch<Product>(`/api/products/${encodeURIComponent(slug)}`, {
      revalidate: PRODUCT_REVALIDATE,
    });
  } catch {
    // Let client fetch and show product or "Product not found" so the page still opens
  }

  return <ProductDetailClient initialProduct={initialProduct} slug={slug} />;
}
