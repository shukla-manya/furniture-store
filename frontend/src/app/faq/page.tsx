"use client";

import { useState } from "react";
import Link from "next/link";

const FAQ_ITEMS = [
  {
    id: "shipping",
    section: "Shipping & delivery",
    questions: [
      {
        q: "How long does delivery take?",
        a: "Standard delivery takes 5–7 business days. Express delivery (2–3 business days) is available at checkout for an additional fee.",
      },
      {
        q: "Do you deliver to my area?",
        a: "We deliver across India. Enter your pincode at checkout to confirm availability. Some remote areas may have extended delivery times.",
      },
      {
        q: "How will I track my order?",
        a: "Once your order ships, you’ll receive a tracking link by email. You can also track it from your account under Order History.",
      },
    ],
  },
  {
    id: "returns",
    section: "Returns & refunds",
    questions: [
      {
        q: "What is your return policy?",
        a: "You can return most items within 30 days of delivery in unused condition and original packaging. Furniture must be disassembled if it was shipped flat.",
      },
      {
        q: "How do I start a return?",
        a: "Go to Account → Order History, select the order, and click Request return. We’ll send a pickup schedule and process the refund once we receive the item.",
      },
      {
        q: "When will I get my refund?",
        a: "Refunds are processed within 5–7 business days after we receive the returned item. The amount will be credited to the original payment method.",
      },
    ],
  },
  {
    id: "orders",
    section: "Orders & payment",
    questions: [
      {
        q: "What payment methods do you accept?",
        a: "We accept credit/debit cards, UPI, net banking, and wallets via Razorpay. All transactions are secure.",
      },
      {
        q: "Can I change or cancel my order?",
        a: "You can cancel for a full refund if the order hasn’t shipped yet. After shipping, please use the return process. Address changes may be possible before dispatch—contact support.",
      },
      {
        q: "Is my payment secure?",
        a: "Yes. We use Razorpay for payments and do not store your card details. All data is encrypted.",
      },
    ],
  },
  {
    id: "general",
    section: "General",
    questions: [
      {
        q: "Do you offer warranties?",
        a: "Many products include a manufacturer warranty. Check the product page for details. We also stand behind the quality of our furniture and will assist with defects.",
      },
      {
        q: "How do I use a coupon code?",
        a: "Enter the code in the coupon field at checkout and click Apply. The discount will be reflected in your total before payment.",
      },
      {
        q: "Who do I contact for bulk or custom orders?",
        a: "For bulk or custom furniture requests, please use our Contact page or email support@furniturestore.com with your requirements.",
      },
    ],
  },
];

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-stone-200 last:border-b-0 dark:border-stone-700">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-start justify-between gap-4 py-4 text-left"
        aria-expanded={open}
      >
        <span className="font-medium text-stone-900 dark:text-stone-100">{question}</span>
        <span className="shrink-0 text-stone-500 dark:text-stone-400">
          {open ? (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          )}
        </span>
      </button>
      {open && (
        <p className="pb-4 pr-8 text-sm text-stone-600 dark:text-stone-400">{answer}</p>
      )}
    </div>
  );
}

export default function FAQPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold text-stone-900 dark:text-stone-100 sm:text-4xl">
        Frequently asked questions
      </h1>
      <p className="mt-3 text-stone-600 dark:text-stone-400">
        Quick answers to common questions. Can’t find what you need?{" "}
        <Link href="/contact" className="font-medium text-stone-900 underline hover:no-underline dark:text-stone-100">
          Contact us
        </Link>
        .
      </p>

      <div className="mt-10 space-y-12">
        {FAQ_ITEMS.map((block) => (
          <section key={block.id} id={block.id} className="scroll-mt-24">
            <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
              {block.section}
            </h2>
            <div className="rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-900">
              <div className="divide-y divide-stone-200 px-4 dark:divide-stone-700 sm:px-6">
                {block.questions.map((item, i) => (
                  <FaqItem key={i} question={item.q} answer={item.a} />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <p className="mt-12 text-center text-sm text-stone-500 dark:text-stone-400">
        <Link href="/support" className="hover:text-stone-700 dark:hover:text-stone-300 hover:underline">
          ← Back to Support
        </Link>
      </p>
    </div>
  );
}
