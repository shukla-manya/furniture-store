"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type Order = {
  _id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  status: string;
  address: { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string };
  deliveryOption: { id: string; label: string; price: number; days: string };
  items: Array<{ slug: string; name: string; price: number; quantity: number }>;
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  estimatedDelivery?: string;
  createdAt: string;
  razorpayPaymentId?: string;
};

const REFUNDABLE = ["confirmed", "shipped", "delivered"];
const STATUS_OPTIONS = ["pending", "confirmed", "shipped", "delivered", "cancelled", "failed", "refunded"];

export default function AdminOrderDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const token = useAuthStore((s) => s.token);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [updating, setUpdating] = useState(false);
  const [refunding, setRefunding] = useState(false);

  function load() {
    if (!token || !id) return;
    api<Order>(`/api/admin/orders/${id}`, { token })
      .then((o) => {
        setOrder(o);
        setNewStatus(o.status);
      })
      .catch(() => setError("Order not found"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [token, id]);

  async function updateStatus() {
    if (!token || !order || newStatus === order.status) return;
    setUpdating(true);
    try {
      await api<{ status: string }>(`/api/orders/${order._id}/status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ status: newStatus }),
      });
      setOrder((prev) => prev ? { ...prev, status: newStatus } : null);
    } catch {
      setError("Failed to update status");
    } finally {
      setUpdating(false);
    }
  }

  async function handleRefund() {
    if (!token || !order || !REFUNDABLE.includes(order.status)) return;
    if (!confirm(`Refund ₹${order.total.toLocaleString("en-IN")} for this order? This will process the refund via Razorpay.`)) return;
    setRefunding(true);
    try {
      await api<{ status: string }>(`/api/orders/${order._id}/refund`, { method: "PATCH", token });
      setOrder((prev) => prev ? { ...prev, status: "refunded" } : null);
      setNewStatus("refunded");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Refund failed");
    } finally {
      setRefunding(false);
    }
  }

  if (loading) {
    return (
      <AdminRoute>
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-stone-500">Loading order…</p>
        </div>
      </AdminRoute>
    );
  }
  if (!order) {
    return (
      <AdminRoute>
        <div className="mx-auto max-w-2xl px-4 py-8">
          <p className="text-red-600 dark:text-red-400">{error ?? "Order not found"}</p>
          <Link href="/admin/orders" className="mt-4 inline-block text-sm text-stone-600 hover:underline dark:text-stone-400">
            Back to orders
          </Link>
        </div>
      </AdminRoute>
    );
  }

  return (
    <AdminRoute>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Order {order._id.slice(-8)}
          </h1>
          <Link
            href="/admin/orders"
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            Back to orders
          </Link>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <section className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">
            <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">Customer & delivery</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Customer</p>
                <p className="font-medium text-stone-900 dark:text-stone-100">{order.userName ?? order.address.name}</p>
                <p className="text-sm text-stone-600 dark:text-stone-400">{order.userEmail}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Shipping address</p>
                <p className="text-stone-900 dark:text-stone-100">
                  {order.address.line1}
                  {order.address.line2 ? `, ${order.address.line2}` : ""}<br />
                  {order.address.city}, {order.address.state} {order.address.pincode}
                </p>
                <p className="text-sm text-stone-600 dark:text-stone-400">{order.address.phone}</p>
              </div>
            </div>
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              Delivery: {order.deliveryOption.label} — {order.deliveryOption.days}
              {order.estimatedDelivery && ` · Est. ${new Date(order.estimatedDelivery).toLocaleDateString("en-IN")}`}
            </p>
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">
            <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">Items</h2>
            <ul className="divide-y divide-stone-200 dark:divide-stone-700">
              {order.items.map((item, i) => (
                <li key={i} className="flex justify-between py-2">
                  <span className="text-stone-900 dark:text-stone-100">{item.name} × {item.quantity}</span>
                  <span className="font-medium text-stone-900 dark:text-stone-100">₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1 border-t border-stone-200 pt-4 dark:border-stone-700">
              <div className="flex justify-between text-sm"><span className="text-stone-500">Subtotal</span><span>₹{order.subtotal.toLocaleString("en-IN")}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-sm"><span className="text-stone-500">Discount</span><span>-₹{order.discount.toLocaleString("en-IN")}</span></div>}
              <div className="flex justify-between text-sm"><span className="text-stone-500">Delivery</span><span>₹{order.deliveryFee.toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between font-medium text-stone-900 dark:text-stone-100"><span>Total</span><span>₹{order.total.toLocaleString("en-IN")}</span></div>
            </div>
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">
            <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">Status & actions</h2>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Order status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={updateStatus}
                disabled={updating || newStatus === order.status}
                className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                {updating ? "Updating…" : "Update status"}
              </button>
              {REFUNDABLE.includes(order.status) && (
                <button
                  type="button"
                  onClick={handleRefund}
                  disabled={refunding}
                  className="rounded-md border border-purple-300 bg-purple-50 px-4 py-2 text-sm font-medium text-purple-800 hover:bg-purple-100 dark:border-purple-700 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50 disabled:opacity-50"
                >
                  {refunding ? "Processing…" : "Refund order"}
                </button>
              )}
            </div>
            {order.razorpayPaymentId && (
              <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
                Payment ID: {order.razorpayPaymentId}
              </p>
            )}
          </section>
        </div>
      </div>
    </AdminRoute>
  );
}
