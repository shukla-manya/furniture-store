import Link from "next/link";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-stone-100 to-amber-50/50 px-4 py-20 sm:px-6 sm:py-28 dark:from-stone-900 dark:to-stone-950">
      <div className="mx-auto max-w-7xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl md:text-6xl dark:text-stone-100">
          Furniture that feels like home
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-stone-600 dark:text-stone-400">
          Discover sofas, tables, and more. Quality craftsmanship and modern design for every room.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/products"
            className="rounded-xl bg-stone-900 px-6 py-3 text-base font-medium text-white shadow-lg hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
          >
            Shop products
          </Link>
          <Link
            href="/#categories"
            className="rounded-xl border-2 border-stone-900 px-6 py-3 text-base font-medium text-stone-900 hover:bg-stone-900 hover:text-white dark:border-stone-100 dark:text-stone-100 dark:hover:bg-stone-100 dark:hover:text-stone-900"
          >
            Browse categories
          </Link>
        </div>
      </div>
    </section>
  );
}
