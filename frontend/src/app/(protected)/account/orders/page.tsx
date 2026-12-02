"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";

type Order = {
  _id: string;
  status: string;
  total: number;
  createdAt: string;
  estimatedDelivery?: string;
};

export default function OrderHistoryPage() {
  const token = useAuthStore((s) => s.token);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    api<{ items: Order[]; pagination: { totalPages: number } }>(`/api/orders?page=${page}&limit=10`, { token })
      .then((data) => {
        setOrders((prev) => (page === 1 ? (data.items ?? []) : [...prev, ...(data.items ?? [])]));
        setHasMore(page < (data.pagination?.totalPages ?? 0));
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [token, page]);

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Link href="/account" className="text-sm text-stone-600 hover:text-stone-900">← Dashboard</Link>
        <h1 className="mt-4 text-2xl font-bold text-stone-900">Order history</h1>
        <p className="mt-1 text-stone-600">View and track your orders.</p>
        {loading && orders.length === 0 ? (
          <p className="mt-8 text-stone-500">Loading...</p>
        ) : orders.length === 0 ? (
          <p className="mt-8 text-stone-500">No orders yet.</p>
        ) : (
          <ul className="mt-8 space-y-4">
            {orders.map((o) => (
              <li key={o._id} className="rounded-2xl border border-stone-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-stone-900">Order #{String(o._id).slice(-8)}</p>
                    <p className="text-sm text-stone-500">{new Date(o.createdAt).toLocaleDateString()} · ₹{(o.total / 1000).toFixed(1)}k</p>
                    <p className="mt-1 text-sm capitalize text-stone-600">{o.status}</p>
                  </div>
                  <Link href={"/account/orders/" + o._id} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800">
                    Track
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {hasMore && orders.length > 0 && (
          <div className="mt-6 text-center">
            <button type="button" onClick={() => setPage((p) => p + 1)} disabled={loading} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-60">
              {loading ? "Loading..." : "Load more"}
            </button>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
