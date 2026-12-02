"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type OrderItem = {
  _id: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  status: string;
  total: number;
  createdAt: string;
  address?: { name: string; city: string };
};

type ListResponse = {
  items: OrderItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  confirmed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  shipped: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  delivered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  failed: "bg-stone-100 text-stone-800 dark:bg-stone-700 dark:text-stone-300",
  refunded: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
};

export default function AdminOrdersPage() {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  function load() {
    if (!token) return;
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (statusFilter) params.set("status", statusFilter);
    api<ListResponse>(`/api/admin/orders?${params}`, { token })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    setLoading(true);
    load();
  }, [token, page, statusFilter]);

  return (
    <AdminRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Order Management
          </h1>
          <div className="flex items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <Link
              href="/admin/dashboard"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Dashboard
            </Link>
          </div>
        </div>

        {loading && (
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-stone-500">Loading orders...</p>
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}
        {!loading && data && (
          <>
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-900">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-700">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Order ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Total</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Date</th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                    {data.items.map((order) => (
                      <tr key={order._id} className="bg-white dark:bg-stone-900">
                        <td className="px-4 py-3 font-mono text-sm text-stone-600 dark:text-stone-400">
                          {order._id.slice(-8)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-stone-900 dark:text-stone-100">{order.userName ?? order.address?.name ?? "—"}</div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">{order.userEmail ?? "—"}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status] ?? "bg-stone-100 text-stone-800 dark:bg-stone-700 dark:text-stone-300"}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-stone-900 dark:text-stone-100">
                          ₹{order.total.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "short" }) : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/admin/orders/${order._id}`}
                            className="rounded border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 dark:border-stone-700">
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} orders)
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="rounded border border-stone-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50 dark:border-stone-600 dark:bg-stone-800"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((p) => p + 1)}
                      disabled={page >= data.pagination.totalPages}
                      className="rounded border border-stone-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50 dark:border-stone-600 dark:bg-stone-800"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminRoute>
  );
}
