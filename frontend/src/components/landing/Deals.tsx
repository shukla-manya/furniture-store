import { OptimizedImage } from "@/components/ui/OptimizedImage";

export function Deals() {
  return (
    <section id="deals" className="scroll-mt-20 bg-stone-900 px-4 py-16 text-white sm:px-6 sm:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row md:gap-12">
          <div>
            <span className="text-sm font-medium uppercase tracking-wide text-amber-400">
              Limited time
            </span>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
              Up to 30% off living room sets
            </h2>
            <p className="mt-4 max-w-md text-stone-300">
              Combine a sofa, coffee table, and sideboard. Use code LIVING30 at checkout.
            </p>
            <a
              href="#"
              className="mt-6 inline-block rounded-lg bg-amber-500 px-6 py-3 font-medium text-stone-900 hover:bg-amber-400"
            >
              Shop the deal
            </a>
          </div>
          <div className="relative h-48 w-full max-w-md overflow-hidden rounded-2xl md:h-64">
            <OptimizedImage
              src="https://images.unsplash.com/photo-1586023492125-2dae2a80f2b0?w=600&q=80"
              alt="Living room furniture"
              fill
              className="object-cover opacity-90"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
