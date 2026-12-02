import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Support — Furniture Store",
  description: "Get help with orders, returns, and general inquiries.",
};

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold text-stone-900 dark:text-stone-100 sm:text-4xl">
        Support
      </h1>
      <p className="mt-3 text-stone-600 dark:text-stone-400">
        We’re here to help. Choose an option below or reach out directly.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <Link
          href="/contact"
          className="group flex flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-stone-300 hover:shadow-md dark:border-stone-700 dark:bg-stone-900 dark:hover:border-stone-600"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-100 text-stone-600 group-hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:group-hover:bg-stone-700">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </span>
          <h2 className="mt-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            Contact us
          </h2>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Send a message, get a callback, or find our address and phone number.
          </p>
          <span className="mt-4 text-sm font-medium text-stone-700 group-hover:underline dark:text-stone-300">
            Go to Contact →
          </span>
        </Link>

        <Link
          href="/faq"
          className="group flex flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-stone-300 hover:shadow-md dark:border-stone-700 dark:bg-stone-900 dark:hover:border-stone-600"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-100 text-stone-600 group-hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:group-hover:bg-stone-700">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
          <h2 className="mt-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            FAQ
          </h2>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Answers to common questions about orders, shipping, returns, and payments.
          </p>
          <span className="mt-4 text-sm font-medium text-stone-700 group-hover:underline dark:text-stone-300">
            View FAQ →
          </span>
        </Link>
      </div>

      <section className="mt-12 rounded-2xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-700 dark:bg-stone-900/50 sm:p-8">
        <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
          Quick links
        </h2>
        <ul className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-400">
          <li>
            <Link href="/account/orders" className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline">
              Track your order
            </Link>
          </li>
          <li>
            <Link href="/faq#returns" className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline">
              Returns & refunds
            </Link>
          </li>
          <li>
            <Link href="/faq#shipping" className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline">
              Shipping & delivery
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
