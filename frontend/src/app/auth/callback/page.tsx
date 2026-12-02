"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, type User } from "@/store/auth";
import { api } from "@/lib/api";

function AuthCallbackInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      router.replace("/");
      return;
    }
    (async () => {
      try {
        const data = await api<{ user: User }>("/api/auth/me", { token });
        if (data?.user) setAuth(data.user, token);
        else setAuth(null, token);
      } catch {
        setAuth(null, token);
      }
      router.replace("/");
    })();
  }, [searchParams, router, setAuth]);

  return <p className="p-8">Signing you in...</p>;
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading...</p>}>
      <AuthCallbackInner />
    </Suspense>
  );
}
