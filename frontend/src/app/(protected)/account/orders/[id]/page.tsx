"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

type Order = {
  _id: string;
  status: string;
  address: { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string };
  deliveryOption: { label: string; days: string };
  items: Array<{ name: string; price: number; quantity: number }>;
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  estimatedDelivery?: string;
  createdAt: string;
};

export default function TrackOrderPage() {
  const params = useParams();
  const id = params?.id as string;
  const token = useAuthStore((s) => s.token);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id || !token) {
      setLoading(false);
      return;
    }
    api<Order>("/api/orders/" + id, { token })
      .then(setOrder)
      .catch(() => setError("Order not found."))
      .finally(() => setLoading(false));
  }, [id, token]);

  useEffect(() => {
    if (!id || !order) return;
    const socket = getSocket();
    if (!socket) return;
    const room = `order:${id}`;
    socket.emit("join", room);
    const onUpdated = (payload: { status?: string; estimatedDelivery?: string }) => {
      setOrder((prev) =>
        prev ? { ...prev, status: payload.status ?? prev.status, estimatedDelivery: payload.estimatedDelivery ?? prev.estimatedDelivery } : prev
      );
    };
    socket.on("order:updated", onUpdated);
    return () => {
      socket.emit("leave", room);
      socket.off("order:updated", onUpdated);
    };
  }, [id, !!order]);

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="mx-auto max-w-2xl px-4 py-8">
          <p className="text-stone-500">Loading order...</p>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !order) {
    return (
      <ProtectedRoute>
        <div className="mx-auto max-w-2xl px-4 py-8">
          <p className="text-stone-600">{error || "Order not found."}</p>
          <Link href="/account/orders" className="mt-4 inline-block font-medium text-stone-900 hover:underline">Back to orders</Link>
        </div>
      </ProtectedRoute>
    );
  }

  const estimatedDate = order.estimatedDelivery
    ? new Date(order.estimatedDelivery).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : null;

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Link href="/account/orders" className="text-sm text-stone-600 hover:text-stone-900">← Order history</Link>
        <h1 className="mt-4 text-2xl font-bold text-stone-900">Track order</h1>
        <p className="mt-1 text-stone-600">Order #{String(order._id).slice(-8)}</p>

        <div className="mt-8 space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-stone-500 uppercase tracking-wide">Status</h2>
            <p className="mt-2 text-lg font-semibold capitalize text-stone-900">{order.status}</p>
          </div>

          {estimatedDate && (
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6">
              <h2 className="text-sm font-semibold text-stone-500 uppercase tracking-wide">Estimated delivery</h2>
              <p className="mt-2 text-stone-900">{estimatedDate}</p>
              <p className="mt-1 text-sm text-stone-600">{order.deliveryOption.label} · {order.deliveryOption.days}</p>
            </div>
          )}

          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-stone-500 uppercase tracking-wide">Shipping address</h2>
            <p className="mt-2 font-medium text-stone-900">{order.address.name}</p>
            <p className="text-sm text-stone-600">{order.address.line1}{order.address.line2 ? ", " + order.address.line2 : ""}</p>
            <p className="text-sm text-stone-600">{order.address.city}, {order.address.state} {order.address.pincode}</p>
            <p className="text-sm text-stone-600">{order.address.phone}</p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-stone-500 uppercase tracking-wide">Items</h2>
            <ul className="mt-4 space-y-2">
              {order.items.map((item, i) => (
                <li key={i} className="flex justify-between text-sm">
                  <span className="text-stone-700">{item.name} × {item.quantity}</span>
                  <span className="text-stone-900">₹{((item.price * item.quantity) / 1000).toFixed(1)}k</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 font-semibold text-stone-900">Total ₹{(order.total / 1000).toFixed(1)}k</p>
          </div>
        </div>

        <Link href="/account" className="mt-8 inline-block text-sm font-medium text-stone-700 hover:underline">Back to dashboard</Link>
      </div>
    </ProtectedRoute>
  );
}
