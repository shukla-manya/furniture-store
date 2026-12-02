"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api, getApiUrl } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type ProductItem = {
  _id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  stock: number;
  images: string[];
};

type ListResponse = {
  items: ProductItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export default function AdminProductsPage() {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stockUpdates, setStockUpdates] = useState<Record<string, number>>({});
  const [savingStock, setSavingStock] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function load() {
    if (!token) return;
    api<ListResponse>("/api/products?limit=100", { token })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [token]);

  async function updateStock(id: string) {
    const value = stockUpdates[id] ?? 0;
    if (!token) return;
    setSavingStock(id);
    try {
      await api(`/api/products/${id}/stock`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ stock: Math.max(0, Math.floor(Number(value)) || 0) }),
      });
      setStockUpdates((s) => {
        const next = { ...s };
        delete next[id];
        return next;
      });
      load();
    } catch {
    } finally {
      setSavingStock(null);
    }
  }

  async function deleteProduct(id: string, name: string) {
    if (!token || !confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await api(`/api/products/${id}`, { method: "DELETE", token });
      load();
    } catch {
      setError("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Product Management
          </h1>
          <div className="flex gap-3">
            <Link
              href="/admin/dashboard"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Dashboard
            </Link>
            <Link
              href="/admin/products/new"
              className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              Add Product
            </Link>
          </div>
        </div>

        {loading && (
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-stone-500">Loading products...</p>
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}
        {!loading && data && (
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-900">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-700">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Product</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Slug</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Category</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Price</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Stock</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                  {data.items.map((item) => (
                    <tr key={item._id} className="bg-white dark:bg-stone-900">
                      <td className="flex items-center gap-3 px-4 py-3">
                        {item.images?.[0] ? (
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded border border-stone-200 dark:border-stone-600">
                            <img
                              src={item.images[0].startsWith("http") ? item.images[0] : getApiUrl() + item.images[0]}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-stone-200 bg-stone-100 text-stone-400 dark:border-stone-600 dark:bg-stone-800">
                            —
                          </div>
                        )}
                        <span className="font-medium text-stone-900 dark:text-stone-100">{item.name}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">{item.slug}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">{item.category}</td>
                      <td className="px-4 py-3 text-right font-medium text-stone-900 dark:text-stone-100">₹{item.price.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={stockUpdates[item._id] ?? item.stock}
                            onChange={(e) => setStockUpdates((s) => ({ ...s, [item._id]: Number(e.target.value) }))}
                            className="w-20 rounded border border-stone-300 bg-white px-2 py-1 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                          />
                          <button
                            type="button"
                            onClick={() => updateStock(item._id)}
                            disabled={savingStock === item._id}
                            className="rounded bg-stone-200 px-2 py-1 text-xs font-medium text-stone-700 hover:bg-stone-300 disabled:opacity-50 dark:bg-stone-600 dark:text-stone-200 dark:hover:bg-stone-500"
                          >
                            {savingStock === item._id ? "…" : "Update"}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Link
                            href={`/admin/products/edit/${item.slug}`}
                            className="rounded border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => deleteProduct(item._id, item.name)}
                            disabled={deletingId === item._id}
                            className="rounded border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:bg-stone-800 dark:text-red-300 dark:hover:bg-red-950"
                          >
                            {deletingId === item._id ? "…" : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.pagination.totalPages > 1 && (
              <p className="border-t border-stone-200 px-4 py-2 text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
                Showing {data.items.length} of {data.pagination.total} products
              </p>
            )}
          </div>
        )}
      </div>
    </AdminRoute>
  );
}
