"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuthStore, type UserRole } from "@/store/auth";
import { useWishlistStore } from "@/store/wishlist";
import { api } from "@/lib/api";

type OrderSummary = {
  _id: string;
  status: string;
  total: number;
  createdAt: string;
  estimatedDelivery?: string;
};

type SavedAddress = {
  _id: string;
  label: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
};

export default function AccountPage() {
  const { user, token, setAuth } = useAuthStore();
  const wishlistItems = useWishlistStore((s) => s.items);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [newAddress, setNewAddress] = useState(false);
  const [formAddress, setFormAddress] = useState<Partial<SavedAddress>>({ label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" });
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !user) return;
    api<{ user: { id: string; email: string; name: string; avatar?: string; role?: string } }>("/api/auth/me", { token })
      .then((data) => setAuth({ ...data.user, role: (data.user.role as UserRole | undefined) ?? undefined }, token))
      .catch(() => setAuth(null, null));
  }, [token, user, setAuth]);

  useEffect(() => {
    if (user) setNameValue(user.name);
  }, [user?.name]);

  useEffect(() => {
    if (!token) return;
    api<{ items: OrderSummary[] }>("/api/orders?limit=5", { token })
      .then((data) => setOrders(data.items ?? []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    api<{ items: SavedAddress[] }>("/api/addresses", { token })
      .then((data) => setAddresses(data.items ?? []))
      .catch(() => setAddresses([]))
      .finally(() => setLoadingAddresses(false));
  }, [token]);

  async function saveProfile() {
    if (!token || !nameValue.trim()) return;
    setSavingProfile(true);
    try {
      const data = await api<{ user: { id: string; email: string; name: string; avatar?: string; role?: string } }>(
        "/api/auth/me",
        { method: "PATCH", token, body: JSON.stringify({ name: nameValue.trim() }) }
      );
      setAuth({ ...data.user, role: (data.user.role as UserRole | undefined) ?? undefined }, token);
      setEditingName(false);
    } catch {
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveAddress() {
    if (!token) return;
    const a = formAddress;
    if (!a.name?.trim() || !a.phone?.trim() || !a.line1?.trim() || !a.city?.trim() || !a.state?.trim() || !a.pincode?.trim()) return;
    try {
      if (editingAddressId) {
        await api("/api/addresses/" + editingAddressId, {
          method: "PATCH",
          token,
          body: JSON.stringify(a),
        });
        setAddresses((prev) => prev.map((ad) => (ad._id === editingAddressId ? { ...ad, ...a } : ad)));
        setEditingAddressId(null);
      } else {
        const created = await api<SavedAddress>("/api/addresses", {
          method: "POST",
          token,
          body: JSON.stringify(a),
        });
        setAddresses((prev) => [...prev, created]);
        setNewAddress(false);
      }
      setFormAddress({ label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" });
    } catch {
    }
  }

  async function deleteAddress(id: string) {
    if (!token) return;
    try {
      await api("/api/addresses/" + id, { method: "DELETE", token });
      setAddresses((prev) => prev.filter((a) => a._id !== id));
      if (editingAddressId === id) setEditingAddressId(null);
    } catch {
    }
  }

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-stone-900">Dashboard</h1>
        <p className="mt-1 text-stone-600">Manage your profile, orders and addresses.</p>

        <section className="mt-10 rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-stone-900">Profile</h2>
          {user && (
            <div className="mt-4 flex flex-wrap items-start gap-4">
              <div className="h-16 w-16 shrink-0 rounded-full bg-stone-200 overflow-hidden">
                {user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" loading="lazy" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                {editingName ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={nameValue}
                      onChange={(e) => setNameValue(e.target.value)}
                      className="rounded-lg border border-stone-300 px-3 py-2"
                    />
                    <button onClick={saveProfile} disabled={savingProfile} className="rounded-lg bg-stone-900 px-4 py-2 text-sm text-white hover:bg-stone-800 disabled:opacity-60">
                      Save
                    </button>
                    <button type="button" onClick={() => { setEditingName(false); setNameValue(user.name); }} className="rounded-lg border border-stone-300 px-4 py-2 text-sm">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="font-semibold text-stone-900">{user.name}</p>
                    <p className="text-stone-600">{user.email}</p>
                    {user.role && <p className="mt-1 text-sm capitalize text-stone-500">{user.role}</p>}
                    <button type="button" onClick={() => setEditingName(true)} className="mt-2 text-sm font-medium text-stone-700 hover:underline">
                      Edit name
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900">Order history</h2>
            <Link href="/account/orders" className="text-sm font-medium text-stone-700 hover:underline">
              View all
            </Link>
          </div>
          {loadingOrders ? (
            <p className="mt-4 text-sm text-stone-500">Loading...</p>
          ) : orders.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">No orders yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {orders.map((o) => (
                <li key={o._id} className="flex items-center justify-between rounded-xl border border-stone-200 py-3 px-4">
                  <div>
                    <p className="font-medium text-stone-900">Order #{String(o._id).slice(-8)}</p>
                    <p className="text-sm text-stone-500">{new Date(o.createdAt).toLocaleDateString()} · ₹{(o.total / 1000).toFixed(1)}k</p>
                  </div>
                  <Link href={"/account/orders/" + o._id} className="text-sm font-medium text-stone-700 hover:underline">
                    Track
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-stone-900">Saved addresses</h2>
          {loadingAddresses ? (
            <p className="mt-4 text-sm text-stone-500">Loading...</p>
          ) : (
            <>
              <ul className="mt-4 space-y-3">
                {addresses.map((a) => (
                  <li key={a._id} className="rounded-xl border border-stone-200 p-4">
                    {editingAddressId === a._id ? (
                      <AddressForm
                        address={formAddress}
                        setAddress={setFormAddress}
                        onSave={() => saveAddress()}
                        onCancel={() => { setEditingAddressId(null); setFormAddress({ label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" }); }}
                      />
                    ) : (
                      <>
                        <p className="font-medium text-stone-900">{a.label} · {a.name}</p>
                        <p className="mt-1 text-sm text-stone-600">{a.line1}{a.line2 ? ", " + a.line2 : ""}, {a.city}, {a.state} {a.pincode}</p>
                        <p className="text-sm text-stone-500">{a.phone}</p>
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => { setEditingAddressId(a._id); setFormAddress(a); }} className="text-sm text-stone-700 hover:underline">Edit</button>
                          <button type="button" onClick={() => deleteAddress(a._id)} className="text-sm text-red-600 hover:underline">Delete</button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {newAddress || addresses.length === 0 ? (
                <div className="mt-4 rounded-xl border border-stone-200 border-dashed p-4">
                  <AddressForm
                    address={formAddress}
                    setAddress={setFormAddress}
                    onSave={() => saveAddress()}
                    onCancel={() => { setNewAddress(false); setFormAddress({ label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" }); }}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNewAddress(true);
                    setFormAddress({ label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" });
                  }}
                  className="mt-4 text-sm font-medium text-stone-700 hover:underline"
                >
                  + Add address
                </button>
              )}
            </>
          )}
        </section>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900">Wishlist</h2>
            <Link href="/wishlist" className="text-sm font-medium text-stone-700 hover:underline">
              View all
            </Link>
          </div>
          <p className="mt-4 text-sm text-stone-600">{wishlistItems.length} item{wishlistItems.length !== 1 ? "s" : ""} saved.</p>
          {wishlistItems.length > 0 && (
            <Link href="/wishlist" className="mt-2 inline-block rounded-lg bg-stone-100 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-200">
              Open wishlist
            </Link>
          )}
        </section>
      </div>
    </ProtectedRoute>
  );
}

function AddressForm({
  address,
  setAddress,
  onSave,
  onCancel,
}: {
  address: Partial<SavedAddress>;
  setAddress: (a: Partial<SavedAddress>) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-3">
      <input type="text" placeholder="Label (e.g. Home)" value={address.label ?? ""} onChange={(e) => setAddress({ ...address, label: e.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      <input type="text" placeholder="Name" value={address.name ?? ""} onChange={(e) => setAddress({ ...address, name: e.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      <input type="tel" placeholder="Phone" value={address.phone ?? ""} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      <input type="text" placeholder="Address line 1" value={address.line1 ?? ""} onChange={(e) => setAddress({ ...address, line1: e.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      <input type="text" placeholder="Address line 2 (optional)" value={address.line2 ?? ""} onChange={(e) => setAddress({ ...address, line2: e.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      <div className="grid grid-cols-2 gap-2">
        <input type="text" placeholder="City" value={address.city ?? ""} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        <input type="text" placeholder="State" value={address.state ?? ""} onChange={(e) => setAddress({ ...address, state: e.target.value })} className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      </div>
      <input type="text" placeholder="Pincode" value={address.pincode ?? ""} onChange={(e) => setAddress({ ...address, pincode: e.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
      <div className="flex gap-2">
        <button type="button" onClick={onSave} className="rounded-lg bg-stone-900 px-4 py-2 text-sm text-white hover:bg-stone-800">Save</button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-stone-300 px-4 py-2 text-sm">Cancel</button>
      </div>
    </div>
  );
}
