"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type UserItem = {
  _id: string;
  email: string;
  name: string;
  role: string;
  isBlocked?: boolean;
  createdAt: string;
};

type ListResponse = {
  items: UserItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export default function AdminUsersPage() {
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.user);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  function load() {
    if (!token) return;
    api<ListResponse>(`/api/admin/users?page=${page}&limit=20`, { token })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    setLoading(true);
    load();
  }, [token, page]);

  async function toggleBlock(user: UserItem) {
    if (!token) return;
    if (currentUser?.id && user._id === currentUser.id) {
      setError("You cannot block yourself");
      return;
    }
    const nextBlocked = !user.isBlocked;
    if (nextBlocked && !confirm(`Block ${user.email}? They will not be able to log in.`)) return;
    setTogglingId(user._id);
    setError(null);
    try {
      await api<{ user: { id: string; isBlocked: boolean } }>(`/api/admin/users/${user._id}/block`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ blocked: nextBlocked }),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((u) =>
                u._id === user._id ? { ...u, isBlocked: nextBlocked } : u
              ),
            }
          : null
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <AdminRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            User Management
          </h1>
          <Link
            href="/admin/dashboard"
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            Dashboard
          </Link>
        </div>

        {loading && (
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-stone-500">Loading users...</p>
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
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Joined</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-stone-500 dark:text-stone-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                  {data.items.map((user) => {
                    const isSelf = currentUser?.id && user._id === currentUser.id;
                    return (
                      <tr key={user._id} className="bg-white dark:bg-stone-900">
                        <td className="px-4 py-3 font-medium text-stone-900 dark:text-stone-100">{user.name}</td>
                        <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">{user.email}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${user.role === "admin" ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" : "bg-stone-100 text-stone-800 dark:bg-stone-700 dark:text-stone-300"}`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {user.isBlocked ? (
                            <span className="text-red-600 dark:text-red-400">Blocked</span>
                          ) : (
                            <span className="text-green-600 dark:text-green-400">Active</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-stone-500 dark:text-stone-400">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN", { dateStyle: "short" }) : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isSelf ? (
                            <span className="text-xs text-stone-400">(you)</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleBlock(user)}
                              disabled={togglingId === user._id}
                              className={`rounded px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${
                                user.isBlocked
                                  ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50"
                                  : "bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                              }`}
                            >
                              {togglingId === user._id ? "…" : user.isBlocked ? "Unblock" : "Block"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {data.pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 dark:border-stone-700">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} users)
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
        )}
      </div>
    </AdminRoute>
  );
}
