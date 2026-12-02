"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";

type ProtectedRouteProps = {
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

export function ProtectedRoute({ children, fallback }: ProtectedRouteProps) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (token === null && user === null) {
      const params = new URLSearchParams({ redirect: typeof window !== "undefined" ? window.location.pathname : "" });
      router.replace(`/login?${params.toString()}`);
    }
  }, [token, user, router]);

  if (token === null && user === null) {
    return fallback ?? (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-stone-500">Redirecting to login...</p>
      </div>
    );
  }

  return <>{children}</>;
}
