"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, useRef, Suspense } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";

type Order = {
  _id: string;
  status: string;
  address: { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string };
  deliveryOption: { id: string; label: string; price: number; days: string };
  items: Array<{ name: string; price: number; quantity: number }>;
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  estimatedDelivery?: string;
  createdAt: string;
};

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const token = useAuthStore((s) => s.token);
  const orderId = searchParams.get("id");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(!!orderId);
  const [error, setError] = useState("");
  const invoiceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    if (!token) {
      setError("Sign in to view this order.");
      setLoading(false);
      return;
    }
    api<Order>("/api/orders/" + orderId, { token })
      .then(setOrder)
      .catch(() => setError("Order not found."))
      .finally(() => setLoading(false));
  }, [orderId, token]);

  function handlePrintInvoice() {
    if (!invoiceRef.current) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>Invoice - Order ${order?._id ?? ""}</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 24px; max-width: 560px; margin: 0 auto; color: #1c1917; }
          h1 { font-size: 1.25rem; margin-bottom: 8px; }
          p { margin: 4px 0; font-size: 14px; color: #57534e; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
          th, td { text-align: left; padding: 8px 0; border-bottom: 1px solid #e7e5e4; }
          th { color: #78716c; font-weight: 500; }
          .total { font-weight: 600; font-size: 1rem; margin-top: 8px; }
          @media print { body { padding: 0; } }
        </style>
        </head>
        <body>
          ${invoiceRef.current.innerHTML}
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 250);
  }

  function handleDownloadInvoice() {
    if (!invoiceRef.current || !order) return;
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Invoice - Order ${order._id}</title>
<style>
body { font-family: system-ui, sans-serif; padding: 24px; max-width: 560px; margin: 0 auto; color: #1c1917; }
h1 { font-size: 1.25rem; margin-bottom: 8px; }
p { margin: 4px 0; font-size: 14px; color: #57534e; }
table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
th, td { text-align: left; padding: 8px 0; border-bottom: 1px solid #e7e5e4; }
th { color: #78716c; font-weight: 500; }
.total { font-weight: 600; font-size: 1rem; margin-top: 8px; }
</style>
</head>
<body>
${invoiceRef.current.innerHTML}
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `invoice-order-${order._id}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-stone-600">Loading order...</p>
      </div>
    );
  }

  if (!orderId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-full bg-emerald-100 p-4 inline-block">
          <svg className="h-12 w-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="mt-6 text-2xl font-bold text-stone-900">Order placed successfully</h1>
        <p className="mt-2 text-stone-600">Thank you for your purchase.</p>
        <Link href="/products" className="mt-8 inline-block rounded-xl bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-800">
          Continue shopping
        </Link>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-stone-600">{error || "Order not found."}</p>
        <Link href="/" className="mt-4 inline-block font-medium text-stone-900 hover:underline">
          Back to home
        </Link>
      </div>
    );
  }

  const estimatedDate = order.estimatedDelivery
    ? new Date(order.estimatedDelivery).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3 text-emerald-600">
          <div className="rounded-full bg-emerald-100 p-2">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900">Order confirmed</h1>
            <p className="text-sm text-stone-500">Order ID: {order._id}</p>
          </div>
        </div>

        <p className="mt-6 text-stone-600">
          Thank you for your purchase. We’ve received your order and will send an update when it ships.
        </p>

        {estimatedDate && (
          <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 p-4">
            <h2 className="text-sm font-semibold text-stone-900">Estimated delivery</h2>
            <p className="mt-1 text-stone-700">{estimatedDate}</p>
            <p className="mt-1 text-sm text-stone-500">{order.deliveryOption.label} • {order.deliveryOption.days}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handlePrintInvoice}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Print invoice
          </button>
          <button
            type="button"
            onClick={handleDownloadInvoice}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Download invoice
          </button>
        </div>

        <div ref={invoiceRef} className="mt-8 border-t border-stone-200 pt-8 print:border-0 print:pt-4" style={{ display: "none" }}>
          <h1 className="text-lg font-bold text-stone-900">Invoice</h1>
          <p className="text-sm text-stone-500">Order #{order._id}</p>
          <p className="text-sm text-stone-500">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
          <div className="mt-4">
            <p className="font-medium text-stone-900">{order.address.name}</p>
            <p className="text-sm text-stone-600">{order.address.line1}{order.address.line2 ? ", " + order.address.line2 : ""}</p>
            <p className="text-sm text-stone-600">{order.address.city}, {order.address.state} {order.address.pincode}</p>
            <p className="text-sm text-stone-600">{order.address.phone}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td style={{ textAlign: "right" }}>₹{((item.price * item.quantity) / 1000).toFixed(1)}k</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-stone-600">Subtotal: ₹{(order.subtotal / 1000).toFixed(1)}k</p>
          <p className="text-sm text-stone-600">Delivery: ₹{(order.deliveryFee / 100).toFixed(0)}</p>
          <p className="text-sm text-stone-600">Tax: ₹{(order.tax / 1000).toFixed(1)}k</p>
          {order.discount > 0 && <p className="text-sm text-stone-600">Discount: −₹{(order.discount / 1000).toFixed(1)}k</p>}
          <p className="total text-stone-900">Total: ₹{(order.total / 1000).toFixed(1)}k</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/products"
          className="rounded-xl bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-800"
        >
          Continue shopping
        </Link>
        <Link href="/" className="rounded-xl border border-stone-300 px-6 py-3 font-medium text-stone-700 hover:bg-stone-50">
          Back to home
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-lg px-4 py-16 text-center"><p className="text-stone-600">Loading...</p></div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
