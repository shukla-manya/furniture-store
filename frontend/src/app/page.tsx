import dynamic from "next/dynamic";
import { Hero } from "@/components/landing/Hero";
import { FeaturedProducts } from "@/components/landing/FeaturedProducts";
import { Categories } from "@/components/landing/Categories";
import { Testimonials } from "@/components/landing/Testimonials";

const Deals = dynamic(() => import("@/components/landing/Deals").then((m) => ({ default: m.Deals })), {
  loading: () => (
    <section className="scroll-mt-20 bg-stone-900 px-4 py-16 text-white sm:px-6 sm:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="h-48 animate-pulse rounded-2xl bg-stone-800 md:h-64" />
      </div>
    </section>
  ),
});

const TestimonialsLazy = dynamic(
  () => import("@/components/landing/Testimonials").then((m) => ({ default: m.Testimonials })),
  {
    loading: () => (
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="h-64 animate-pulse rounded-2xl bg-stone-100" />
        </div>
      </section>
    ),
  }
);

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedProducts />
      <Categories />
      <Deals />
      <TestimonialsLazy />
    </>
  );
}
