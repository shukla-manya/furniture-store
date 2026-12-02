"use client";

import Link from "next/link";
import { useWishlistStore } from "@/store/wishlist";
import { useCartStore } from "@/store/cart";

export default function WishlistPage() {
  const items = useWishlistStore((s) => s.items);
  const remove = useWishlistStore((s) => s.remove);
  const addItem = useCartStore((s) => s.addItem);

  function moveToCart(
    item: { id: string; slug: string; name: string; price: number; image?: string }
  ) {
    addItem(
      { id: item.id, slug: item.slug, name: item.name, price: item.price, image: item.image },
      1
    );
    remove(item.id);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-stone-900">Wishlist</h1>
      <p className="mt-1 text-stone-600">
        {items.length === 0
          ? "You haven’t saved any products yet."
          : `${items.length} item${items.length !== 1 ? "s" : ""} saved.`}
      </p>

      {items.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-stone-200 bg-stone-50 p-12 text-center">
          <p className="text-stone-600">Save products from the product page to see them here.</p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-xl bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-800"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:shadow-lg"
            >
              <Link href={`/products/${item.slug}`} className="block">
                <div className="aspect-[4/3] overflow-hidden bg-stone-200">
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
                <div className="p-4">
                  <h2 className="font-semibold text-stone-900 hover:underline">{item.name}</h2>
                  <p className="mt-1 text-stone-600">₹{(item.price / 1000).toFixed(0)}k</p>
                </div>
              </Link>
              <div className="flex gap-2 p-4 pt-0">
                <button
                  type="button"
                  onClick={() => moveToCart(item)}
                  className="flex-1 rounded-lg bg-stone-900 py-2 text-sm font-medium text-white hover:bg-stone-800"
                >
                  Move to cart
                </button>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className="rounded-lg border border-stone-300 py-2 px-3 text-sm font-medium text-stone-600 hover:bg-stone-50"
                  aria-label="Remove from wishlist"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
