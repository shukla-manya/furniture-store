"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api, getApiUrl } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type CategoryOption = { slug: string; name: string };
type Product = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  category: string;
  stock: number;
  images: string[];
};

export default function AdminEditProductPage() {
  const router = useRouter();
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const token = useAuthStore((s) => s.token);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [name, setName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("0");
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api<{ categories: CategoryOption[] }>("/api/products/filters", { token })
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => setCategories([]));
  }, [token]);

  useEffect(() => {
    if (!token || !slug) return;
    api<Product>(`/api/products/${slug}`, { token })
      .then((p) => {
        setProduct(p);
        setName(p.name);
        setEditSlug(p.slug);
        setDescription(p.description ?? "");
        setPrice(String(p.price));
        setCategory(p.category);
        setStock(String(p.stock));
        setImages(p.images ?? []);
      })
      .catch(() => setError("Product not found"))
      .finally(() => setLoading(false));
  }, [token, slug]);

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    setError(null);
    const form = new FormData();
    form.append("image", file);
    try {
      const res = await fetch(`${getApiUrl()}/api/uploads/image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Upload failed");
      if (data.url) setImages((prev) => [...prev, data.url]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((u) => u !== url));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !product) return;
    setError(null);
    setSaving(true);
    try {
      await api(`/api/products/${product._id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          name: name.trim(),
          slug: editSlug.trim().toLowerCase().replace(/\s+/g, "-"),
          description: description.trim() || undefined,
          price: Number(price),
          category: category || undefined,
          stock: Math.max(0, Math.floor(Number(stock)) || 0),
          images,
        }),
      });
      router.push("/admin/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <AdminRoute>
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-stone-500">Loading product…</p>
        </div>
      </AdminRoute>
    );
  }
  if (!product) {
    return (
      <AdminRoute>
        <div className="mx-auto max-w-2xl px-4 py-8">
          <p className="text-red-600 dark:text-red-400">{error ?? "Product not found"}</p>
          <Link href="/admin/products" className="mt-4 inline-block text-sm text-stone-600 hover:underline dark:text-stone-400">
            Back to products
          </Link>
        </div>
      </AdminRoute>
    );
  }

  return (
    <AdminRoute>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Edit Product
          </h1>
          <Link
            href="/admin/products"
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            Cancel
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Slug *</label>
            <input
              type="text"
              required
              value={editSlug}
              onChange={(e) => setEditSlug(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Price (₹) *</label>
              <input
                type="number"
                required
                min={0}
                step={0.01}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Stock</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Category *</label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">Images</label>
            <div className="flex flex-wrap gap-3">
              {images.map((url) => (
                <div key={url} className="relative">
                  <img
                    src={url.startsWith("http") ? url : getApiUrl() + url}
                    alt=""
                    className="h-24 w-24 rounded border border-stone-200 object-cover dark:border-stone-600"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(url)}
                    className="absolute -right-1 -top-1 rounded-full bg-red-500 p-0.5 text-white hover:bg-red-600"
                    aria-label="Remove image"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-stone-300 text-stone-500 hover:border-stone-400 hover:text-stone-600 dark:border-stone-600 dark:hover:border-stone-500">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleImageSelect}
                />
                {uploading ? "…" : "+ Upload"}
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
            <Link
              href="/admin/products"
              className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </AdminRoute>
  );
}
