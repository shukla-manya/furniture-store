import Link from "next/link";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

const featured = [
  { id: "1", name: "Nordic Sofa", price: 44999, slug: "nordic-sofa", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80", tag: "Best seller" },
  { id: "2", name: "Oak Dining Table", price: 32999, slug: "oak-dining-table", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=600&q=80", tag: "New" },
  { id: "3", name: "Minimal Bookshelf", price: 18999, slug: "minimal-bookshelf", image: "https://images.unsplash.com/photo-1594620302200-9a762244a156?w=600&q=80", tag: "Popular" },
  { id: "4", name: "Comfort Armchair", price: 24999, slug: "comfort-armchair", image: "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=600&q=80", tag: "" },
];

export function FeaturedProducts() {
  return (
    <section id="featured" className="scroll-mt-20 bg-white px-4 py-16 sm:px-6 sm:py-20 dark:bg-stone-950">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-stone-900 dark:text-stone-100">Featured products</h2>
        <p className="mt-2 text-stone-600 dark:text-stone-400">Handpicked pieces for your space.</p>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((item) => (
            <Link
              key={item.id}
              href={`/products/${item.slug}`}
              aria-label={`View ${item.name}`}
              className="group overflow-hidden rounded-2xl border border-stone-200 bg-stone-50 transition hover:shadow-lg dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
            >
              <div className="aspect-[4/3] relative overflow-hidden bg-stone-200 dark:bg-stone-800">
                <OptimizedImage
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                {item.tag && (
                  <span className="text-xs font-medium uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    {item.tag}
                  </span>
                )}
                <h3 className="mt-1 font-semibold text-stone-900 group-hover:underline dark:text-stone-100">{item.name}</h3>
                <p className="mt-1 text-stone-600 dark:text-stone-400">
                  ₹{(item.price / 1000).toFixed(0)}k
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
