import { create } from "zustand";
import { persist } from "zustand/middleware";

export type UserRole = "user" | "admin";

export type User = {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role?: UserRole;
};

type AuthState = {
  user: User | null;
  token: string | null;
  setAuth: (user: User | null, token: string | null) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: "furniture-auth" }
  )
);

export function isGuest(user: User | null): user is null {
  return user === null;
}

export function isUser(user: User | null): user is User {
  return user !== null && (user.role === "user" || user.role === undefined);
}

export function isAdmin(user: User | null): user is User {
  return user !== null && user.role === "admin";
}
