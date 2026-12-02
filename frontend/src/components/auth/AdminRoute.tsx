"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, isAdmin } from "@/store/auth";

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (token === null && user === null) {
      router.replace("/login?redirect=/admin/dashboard");
      return;
    }
    if (user !== null && !isAdmin(user)) {
      router.replace("/account");
    }
  }, [token, user, router]);

  if (token === null && user === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-stone-500">Redirecting to login...</p>
      </div>
    );
  }
  if (user !== null && !isAdmin(user)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-stone-500">Access denied. Redirecting...</p>
      </div>
    );
  }

  return <>{children}</>;
}
