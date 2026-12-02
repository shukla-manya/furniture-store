import Link from "next/link";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

const categories = [
  { id: "sofas", name: "Sofas", count: "120+", slug: "/products?category=Sofas", image: "https://picsum.photos/seed/sofas/200/200" },
  { id: "tables", name: "Tables", count: "85+", slug: "/products?category=Tables", image: "https://picsum.photos/seed/tables/200/200" },
  { id: "chairs", name: "Chairs", count: "200+", slug: "/products?category=Chairs", image: "https://picsum.photos/seed/chairs/200/200" },
  { id: "beds", name: "Beds", count: "45+", slug: "/products?category=Beds", image: "https://picsum.photos/seed/beds/200/200" },
  { id: "storage", name: "Storage", count: "90+", slug: "/products?category=Storage", image: "https://picsum.photos/seed/storage/200/200" },
];

export function Categories() {
  return (
    <section id="categories" className="scroll-mt-20 bg-stone-50 px-4 py-16 sm:px-6 sm:py-20 dark:bg-stone-900">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-stone-900 dark:text-stone-100">Shop by category</h2>
        <p className="mt-2 text-stone-600 dark:text-stone-400">Find the right piece for every room.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={cat.slug}
              className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white p-8 text-center transition hover:border-stone-400 hover:shadow-md dark:border-stone-700 dark:bg-stone-800 dark:hover:border-stone-600"
            >
              <div className="h-20 w-20 relative overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                <OptimizedImage src={cat.image} alt={cat.name} fill className="object-cover" />
              </div>
              <h3 className="mt-4 font-semibold text-stone-900 dark:text-stone-100">{cat.name}</h3>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{cat.count} products</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
