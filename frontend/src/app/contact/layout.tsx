import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact — Furniture Store",
  description: "Get in touch with our team. Send a message or find our email, phone, and address.",
};

export default function ContactLayout({
  children,
}: { children: React.ReactNode }) {
  return children;
}
