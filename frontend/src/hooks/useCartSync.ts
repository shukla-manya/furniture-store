"use client";

import { useEffect, useRef } from "react";
import { useAuthStore } from "@/store/auth";
import { useCartStore, type CartItem } from "@/store/cart";
import { api } from "@/lib/api";

export function useCartSync() {
  const token = useAuthStore((s) => s.token);
  const items = useCartStore((s) => s.items);
  const setItems = useCartStore((s) => s.setItems);
  const pendingRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!token) return;
    api<{ items: CartItem[] }>("/api/cart", { token })
      .then((data) => setItems(data.items ?? []))
      .catch(() => {});
  }, [token, setItems]);

  useEffect(() => {
    if (!token) return;
    if (pendingRef.current) clearTimeout(pendingRef.current);
    pendingRef.current = setTimeout(() => {
      pendingRef.current = null;
      api("/api/cart", {
        method: "PUT",
        token,
        body: JSON.stringify({
          items: items.map((i) => ({ slug: i.slug, quantity: i.quantity })),
        }),
      }).catch(() => {});
    }, 800);
    return () => {
      if (pendingRef.current) clearTimeout(pendingRef.current);
    };
  }, [token, items]);
}
