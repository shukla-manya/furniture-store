import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ — Furniture Store",
  description: "Frequently asked questions about orders, shipping, returns, and payments.",
};

export default function FAQLayout({
  children,
}: { children: React.ReactNode }) {
  return children;
}
