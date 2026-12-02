"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";

const DELIVERY_OPTIONS = [
  { id: "standard", label: "Standard delivery", price: 99, days: "5-7 business days" },
  { id: "express", label: "Express delivery", price: 199, days: "2-3 business days" },
];

type Address = {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

const emptyAddress: Address = {
  name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
};

type AppliedCoupon = { code: string; discount: number } | null;

type RazorpayInstance = {
  on: (event: string, handler: () => void) => void;
  open: () => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      order_id: string;
      name: string;
      description?: string;
      handler: (res: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void;
    }) => RazorpayInstance;
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const items = useCartStore((s) => s.items);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const clearCart = useCartStore((s) => s.clearCart);

  const [address, setAddress] = useState<Address>(emptyAddress);
  const [deliveryId, setDeliveryId] = useState("standard");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon>(null);
  const [couponError, setCouponError] = useState("");
  const [placing, setPlacing] = useState(false);

  const delivery = DELIVERY_OPTIONS.find((d) => d.id === deliveryId) ?? DELIVERY_OPTIONS[0];
  const subtotal = getSubtotal();
  const tax = getTax();
  const deliveryFee = delivery.price * 100;
  const discount = appliedCoupon?.discount ?? 0;
  const totalPaise = subtotal + tax + deliveryFee - discount;
  const totalINR = totalPaise / 100;

  useEffect(() => {
    if (items.length === 0) router.replace("/cart");
  }, [items.length, router]);

  async function handleApplyCoupon() {
    setCouponError("");
    if (!couponInput.trim()) return;
    try {
      const data = await api<{ valid: boolean; code?: string; discount?: number; message?: string }>(
        "/api/coupons/validate",
        {
          method: "POST",
          body: JSON.stringify({ code: couponInput.trim(), subtotal }),
        }
      );
      if (data.valid && data.code != null && data.discount != null) {
        setAppliedCoupon({ code: data.code, discount: data.discount });
      } else {
        setCouponError(data.message ?? "Invalid coupon");
      }
    } catch {
      setCouponError("Could not validate coupon");
    }
  }

  function handlePlaceOrder() {
    if (!token) {
      router.push("/login?redirect=/checkout");
      return;
    }
    const { name, phone, line1, line2, city, state, pincode } = address;
    if (!name.trim() || !phone.trim() || !line1.trim() || !city.trim() || !state.trim() || !pincode.trim()) {
      return;
    }
    setPlacing(true);
    api<{ orderId: string; razorpayOrderId: string }>("/api/orders", {
      method: "POST",
      token,
      body: JSON.stringify({
        address: { name, phone, line1, line2: line2 || undefined, city, state, pincode },
        deliveryOption: { id: delivery.id, label: delivery.label, price: delivery.price, days: delivery.days },
        items: items.map((i) => ({ id: i.id, slug: i.slug, name: i.name, price: i.price, quantity: i.quantity })),
        subtotal,
        tax,
        deliveryFee,
        discount,
        total: totalPaise,
        couponCode: appliedCoupon?.code || undefined,
      }),
    })
      .then((order) => {
        const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!key || !window.Razorpay) {
          alert("Payment not configured. Add NEXT_PUBLIC_RAZORPAY_KEY_ID and load Razorpay script.");
          setPlacing(false);
          return;
        }
        const rz = new window.Razorpay({
          key,
          amount: Math.round(totalPaise),
          currency: "INR",
          order_id: order.razorpayOrderId,
          name: "Furniture Store",
          handler: async (res) => {
            try {
              await api<{ orderId: string }>("/api/orders/" + order.orderId + "/confirm", {
                method: "PATCH",
                token,
                body: JSON.stringify({
                  razorpayOrderId: res.razorpay_order_id,
                  razorpayPaymentId: res.razorpay_payment_id,
                  razorpaySignature: res.razorpay_signature,
                }),
              });
              clearCart();
              router.push("/order-success?id=" + encodeURIComponent(order.orderId));
            } catch {
              alert("Payment verification failed.");
            } finally {
              setPlacing(false);
            }
          },
        });
        rz.on("payment.failed", () => {
          setPlacing(false);
        });
        rz.open();
      })
      .catch(() => {
        setPlacing(false);
      });
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      {items.length === 0 ? (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-stone-600">Your cart is empty.</p>
        <Link href="/cart" className="mt-4 inline-block font-medium text-stone-900 hover:underline">
          Go to cart
        </Link>
      </div>
      ) : (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-stone-900">Checkout</h1>
      <p className="mt-1 text-stone-600">Complete your order.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-8">
          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-stone-900">Shipping address</h2>
            <form className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-stone-700">Full name</label>
                <input
                  type="text"
                  value={address.name}
                  onChange={(e) => setAddress((a) => ({ ...a, name: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="Name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700">Phone</label>
                <input
                  type="tel"
                  value={address.phone}
                  onChange={(e) => setAddress((a) => ({ ...a, phone: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="10-digit mobile"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-stone-700">Address line 1</label>
                <input
                  type="text"
                  value={address.line1}
                  onChange={(e) => setAddress((a) => ({ ...a, line1: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="Street, building"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-stone-700">Address line 2 (optional)</label>
                <input
                  type="text"
                  value={address.line2}
                  onChange={(e) => setAddress((a) => ({ ...a, line2: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="Apartment, landmark"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700">City</label>
                <input
                  type="text"
                  value={address.city}
                  onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="City"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700">State</label>
                <input
                  type="text"
                  value={address.state}
                  onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="State"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700">Pincode</label>
                <input
                  type="text"
                  value={address.pincode}
                  onChange={(e) => setAddress((a) => ({ ...a, pincode: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="Pincode"
                />
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-stone-900">Delivery option</h2>
            <ul className="mt-4 space-y-3">
              {DELIVERY_OPTIONS.map((opt) => (
                <li key={opt.id}>
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 p-4 hover:bg-stone-50">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="delivery"
                        checked={deliveryId === opt.id}
                        onChange={() => setDeliveryId(opt.id)}
                        className="h-4 w-4 text-stone-900"
                      />
                      <div>
                        <p className="font-medium text-stone-900">{opt.label}</p>
                        <p className="text-sm text-stone-500">{opt.days}</p>
                      </div>
                    </div>
                    <span className="font-medium text-stone-900">₹{opt.price}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-stone-900">Payment method</h2>
            <p className="mt-2 text-sm text-stone-600">Pay securely with Razorpay (cards, UPI, netbanking).</p>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
              <span className="text-2xl">🔒</span>
              <div>
                <p className="font-medium text-stone-900">Razorpay</p>
                <p className="text-sm text-stone-500">You will be redirected to complete payment.</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-2">
          <div className="sticky top-24 rounded-2xl border border-stone-200 bg-stone-50 p-6">
            <h2 className="text-lg font-semibold text-stone-900">Order summary</h2>

            <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between text-sm">
                  <span className="text-stone-700">{i.name} × {i.quantity}</span>
                  <span className="text-stone-900">₹{((i.price * i.quantity) / 1000).toFixed(1)}k</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-stone-200 pt-4">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => { setCouponInput(e.target.value); setCouponError(""); }}
                  placeholder="Coupon code"
                  className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="mt-1 text-xs text-red-600">{couponError}</p>}
              {appliedCoupon && (
                <p className="mt-2 text-sm text-emerald-600">
                  Coupon {appliedCoupon.code} applied (−₹{(appliedCoupon.discount / 1000).toFixed(1)}k)
                </p>
              )}
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-600">Subtotal</dt>
                <dd className="text-stone-900">₹{(subtotal / 1000).toFixed(1)}k</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-600">Delivery</dt>
                <dd className="text-stone-900">₹{delivery.price}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-600">Tax (18%)</dt>
                <dd className="text-stone-900">₹{(tax / 1000).toFixed(1)}k</dd>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-600">
                  <dt>Discount</dt>
                  <dd>−₹{(discount / 1000).toFixed(1)}k</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold">
                <dt className="text-stone-900">Total</dt>
                <dd className="text-stone-900">₹{(totalPaise / 1000).toFixed(1)}k</dd>
              </div>
            </dl>

            {!token && (
              <p className="mt-4 text-sm text-amber-700">
                <Link href="/login?redirect=/checkout" className="font-medium underline">Sign in</Link> to place order.
              </p>
            )}
            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={placing}
              className="mt-6 w-full rounded-xl bg-stone-900 py-3 font-medium text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {placing ? "Opening payment..." : "Place order"}
            </button>
            <Link href="/cart" className="mt-3 block text-center text-sm text-stone-600 hover:text-stone-900">
              Back to cart
            </Link>
          </div>
        </aside>
      </div>
    </div>
      )}
    </>
  );
}
