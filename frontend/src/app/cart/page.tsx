"use client";

import Link from "next/link";
import { useCartStore } from "@/store/cart";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);

  const subtotal = getSubtotal();
  const tax = getTax();
  const total = getTotal();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-stone-900">Your cart</h1>
      <p className="mt-1 text-stone-600">
        {items.length === 0
          ? "Your cart is empty."
          : `${items.length} item${items.length !== 1 ? "s" : ""} in your cart.`}
      </p>

      {items.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-stone-200 bg-stone-50 p-12 text-center">
          <p className="text-stone-600">Add items from the shop to get started.</p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-xl bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-800"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-8 lg:flex-row">
          <ul className="min-w-0 flex-1 space-y-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-200">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-stone-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.slug}`}
                    className="font-semibold text-stone-900 hover:underline"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 text-stone-600">
                    ₹{(item.price / 1000).toFixed(0)}k × {item.quantity}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-stone-300">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        className="px-2 py-1 text-stone-600 hover:bg-stone-100"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        className="px-2 py-1 text-stone-600 hover:bg-stone-100"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-sm text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-medium text-stone-900">
                    ₹{((item.price * item.quantity) / 1000).toFixed(1)}k
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <aside className="w-full shrink-0 lg:w-80">
            <div className="sticky top-24 rounded-2xl border border-stone-200 bg-stone-50 p-6">
              <h2 className="font-semibold text-stone-900">Order summary</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-stone-600">Subtotal</dt>
                  <dd className="font-medium text-stone-900">
                    ₹{(subtotal / 1000).toFixed(1)}k
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-600">Tax (18%)</dt>
                  <dd className="font-medium text-stone-900">
                    ₹{(tax / 1000).toFixed(1)}k
                  </dd>
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-3 text-base">
                  <dt className="font-semibold text-stone-900">Total</dt>
                  <dd className="font-semibold text-stone-900">
                    ₹{(total / 1000).toFixed(1)}k
                  </dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                className="mt-6 block w-full rounded-xl bg-stone-900 py-3 text-center font-medium text-white hover:bg-stone-800"
              >
                Proceed to checkout
              </Link>
              <Link
                href="/products"
                className="mt-3 block text-center text-sm text-stone-600 hover:text-stone-900"
              >
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
