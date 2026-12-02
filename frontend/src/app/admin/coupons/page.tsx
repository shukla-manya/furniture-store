"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type CouponItem = {
  _id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder?: number;
  validFrom?: string;
  validTo?: string;
  maxUses?: number;
  usedCount: number;
  createdAt: string;
};

type ListResponse = { items: CouponItem[] };

function couponStatus(c: CouponItem): string {
  const now = new Date();
  if (c.validTo && new Date(c.validTo) < now) return "Expired";
  if (c.maxUses != null && c.usedCount >= c.maxUses) return "Limit reached";
  if (c.validFrom && new Date(c.validFrom) > now) return "Scheduled";
  return "Active";
}

export default function AdminCouponsPage() {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: "",
    type: "percent" as "percent" | "fixed",
    value: "",
    minOrder: "",
    validFrom: "",
    validTo: "",
    maxUses: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    api<ListResponse>("/api/admin/coupons", { token })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [token]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setFormError(null);
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        code: form.code.trim(),
        type: form.type,
        value: form.type === "percent" ? Math.min(100, Math.max(1, Number(form.value))) : Number(form.value),
      };
      if (form.minOrder) body.minOrder = Number(form.minOrder);
      if (form.validFrom) body.validFrom = form.validFrom;
      if (form.validTo) body.validTo = form.validTo;
      if (form.maxUses) body.maxUses = Math.max(0, Math.floor(Number(form.maxUses)));
      await api("/api/coupons", { method: "POST", token, body: JSON.stringify(body) });
      setForm({ code: "", type: "percent", value: "", minOrder: "", validFrom: "", validTo: "", maxUses: "" });
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Coupon Management
          </h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              {showForm ? "Cancel" : "Create discount"}
            </button>
            <Link
              href="/admin/dashboard"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              Dashboard
            </Link>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="mb-8 rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900"
          >
            <h2 className="mb-4 text-lg font-medium text-stone-800 dark:text-stone-200">New coupon</h2>
            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
                {formError}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Code *</label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="SAVE20"
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Type *</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as "percent" | "fixed" }))}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                >
                  <option value="percent">Percent</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Value *</label>
                <input
                  type="number"
                  required
                  min={form.type === "percent" ? 1 : 0}
                  max={form.type === "percent" ? 100 : undefined}
                  step={form.type === "percent" ? 1 : 0.01}
                  value={form.value}
                  onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                  placeholder={form.type === "percent" ? "10" : "100"}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
                <p className="mt-0.5 text-xs text-stone-500">{form.type === "percent" ? "1–100" : "₹ off"}</p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Min order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.minOrder}
                  onChange={(e) => setForm((f) => ({ ...f, minOrder: e.target.value }))}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Valid from</label>
                <input
                  type="date"
                  value={form.validFrom}
                  onChange={(e) => setForm((f) => ({ ...f, validFrom: e.target.value }))}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Valid to</label>
                <input
                  type="date"
                  value={form.validTo}
                  onChange={(e) => setForm((f) => ({ ...f, validTo: e.target.value }))}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-600 dark:text-stone-400">Max uses</label>
                <input
                  type="number"
                  min={0}
                  value={form.maxUses}
                  onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
                  placeholder="Unlimited"
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                {saving ? "Creating…" : "Create coupon"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading && (
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-stone-500">Loading coupons...</p>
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
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Code</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Type</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Value</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Min order</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Usage</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Valid to</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                  {data.items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-stone-500 dark:text-stone-400">
                        No coupons yet. Create one above.
                      </td>
                    </tr>
                  ) : (
                    data.items.map((c) => {
                      const status = couponStatus(c);
                      return (
                        <tr key={c._id} className="bg-white dark:bg-stone-900">
                          <td className="px-4 py-3 font-mono font-medium text-stone-900 dark:text-stone-100">{c.code}</td>
                          <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">{c.type}</td>
                          <td className="px-4 py-3 text-right text-stone-900 dark:text-stone-100">
                            {c.type === "percent" ? `${c.value}%` : `₹${c.value.toLocaleString("en-IN")}`}
                          </td>
                          <td className="px-4 py-3 text-right text-stone-600 dark:text-stone-400">
                            {c.minOrder != null ? `₹${c.minOrder.toLocaleString("en-IN")}` : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-stone-900 dark:text-stone-100">{c.usedCount}</span>
                            {c.maxUses != null && (
                              <span className="text-stone-500 dark:text-stone-400"> / {c.maxUses}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">
                            {c.validTo ? new Date(c.validTo).toLocaleDateString("en-IN") : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                status === "Active"
                                  ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                  : status === "Expired"
                                    ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                                    : status === "Limit reached"
                                      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                                      : "bg-stone-100 text-stone-800 dark:bg-stone-700 dark:text-stone-300"
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminRoute>
  );
}
