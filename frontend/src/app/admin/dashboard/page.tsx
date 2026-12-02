"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { getSocket } from "@/lib/socket";

type DashboardData = {
  totalSales: number;
  totalUsers: number;
  totalOrders: number;
  ordersByStatus: {
    pending: number;
    confirmed: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    failed: number;
    refunded?: number;
  };
  revenueByDay: { date: string; revenue: number; orders: number }[];
  ordersByDay: { date: string; count: number }[];
};

type AdminNotification = { id: string; message: string; orderId?: string };

export default function AdminDashboardPage() {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  useEffect(() => {
    if (!token) return;
    api<DashboardData>("/api/admin/dashboard", { token })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit("join", "admin");
    const onOrderNew = (payload: { orderId?: string; total?: number }) => {
      const id = `${Date.now()}-new`;
      setNotifications((prev) => [...prev.slice(-4), { id, message: `New order #${(payload.orderId ?? "").slice(-8)} — ₹${(payload.total ?? 0).toLocaleString("en-IN")}`, orderId: payload.orderId }]);
      setData((prev) => prev ? { ...prev, totalOrders: prev.totalOrders + 1 } : null);
      setTimeout(() => setNotifications((n) => n.filter((x) => x.id !== id)), 6000);
    };
    const onOrderUpdated = (payload: { orderId?: string; status?: string }) => {
      const id = `${Date.now()}-upd`;
      setNotifications((prev) => [...prev.slice(-4), { id, message: `Order #${(payload.orderId ?? "").slice(-8)} → ${payload.status ?? ""}`, orderId: payload.orderId }]);
      setTimeout(() => setNotifications((n) => n.filter((x) => x.id !== id)), 6000);
    };
    socket.on("order:new", onOrderNew);
    socket.on("order:updated", onOrderUpdated);
    return () => {
      socket.emit("leave", "admin");
      socket.off("order:new", onOrderNew);
      socket.off("order:updated", onOrderUpdated);
    };
  }, []);

  return (
    <AdminRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {notifications.length > 0 && (
          <div className="mb-4 flex flex-col gap-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-200"
              >
                <span>{n.message}</span>
                {n.orderId && (
                  <Link href={`/admin/orders/${n.orderId}`} className="font-medium underline hover:no-underline">
                    View
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Admin Dashboard
          </h1>
          <div className="flex gap-2">
            <Link
              href="/admin/orders"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Orders
            </Link>
            <Link
              href="/admin/users"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Users
            </Link>
            <Link
              href="/admin/products"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Products
            </Link>
            <Link
              href="/admin/coupons"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Coupons
            </Link>
            <Link
              href="/account"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Account
            </Link>
          </div>
        </div>

        {loading && (
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-stone-500">Loading dashboard...</p>
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}
        {!loading && !error && data && (
          <>
            <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                title="Total Sales"
                value={`₹${data.totalSales.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`}
                subtitle="Confirmed, shipped & delivered orders"
              />
              <StatCard
                title="Total Users"
                value={data.totalUsers.toLocaleString()}
                subtitle="Registered accounts"
              />
              <StatCard
                title="Total Orders"
                value={data.totalOrders.toLocaleString()}
                subtitle="All time"
              />
            </div>

            <div className="mb-10 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">
                  Revenue (last 30 days)
                </h2>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.revenueByDay} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "")}
                      />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                      />
                      <Tooltip
                        formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Revenue"]}
                        labelFormatter={(label) => (label ? new Date(label).toLocaleDateString("en-IN") : "")}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="hsl(142 76% 36%)"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">
                  Orders (last 30 days)
                </h2>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.ordersByDay} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "")}
                      />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        labelFormatter={(label) => (label ? new Date(label).toLocaleDateString("en-IN") : "")}
                      />
                      <Bar dataKey="count" name="Orders" fill="hsl(221 83% 53%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900">
              <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">
                Orders by status
              </h2>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={[
                      { status: "Pending", count: data.ordersByStatus.pending },
                      { status: "Confirmed", count: data.ordersByStatus.confirmed },
                      { status: "Shipped", count: data.ordersByStatus.shipped },
                      { status: "Delivered", count: data.ordersByStatus.delivered },
                      { status: "Cancelled", count: data.ordersByStatus.cancelled },
                      { status: "Failed", count: data.ordersByStatus.failed },
                      { status: "Refunded", count: data.ordersByStatus.refunded ?? 0 },
                    ]}
                    margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="status" tick={{ fontSize: 12 }} width={70} />
                    <Tooltip />
                    <Bar dataKey="count" name="Orders" radius={[0, 4, 4, 0]}>
                      {[
                        "hsl(38 92% 50%)",
                        "hsl(142 76% 36%)",
                        "hsl(221 83% 53%)",
                        "hsl(160 84% 39%)",
                        "hsl(0 84% 60%)",
                        "hsl(0 0% 45%)",
                        "hsl(270 70% 50%)",
                      ].map((fill, i) => (
                        <Cell key={i} fill={fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminRoute>
  );
}

function StatCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-700 dark:bg-stone-900">
      <p className="text-sm font-medium text-stone-500 dark:text-stone-400">{title}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
        {value}
      </p>
      <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">{subtitle}</p>
    </div>
  );
}
