const testimonials = [
  {
    id: "1",
    quote: "The quality and delivery were excellent. Our new sofa is the centerpiece of the living room.",
    author: "Priya S.",
    role: "Mumbai",
  },
  {
    id: "2",
    quote: "Finally found a dining table that fits our space and style. Highly recommend.",
    author: "Rahul M.",
    role: "Bangalore",
  },
  {
    id: "3",
    quote: "Smooth checkout and the furniture arrived well packed. Will order again.",
    author: "Anita K.",
    role: "Delhi",
  },
];

export function Testimonials() {
  return (
    <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 dark:bg-stone-950">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-stone-900 dark:text-stone-100">What customers say</h2>
        <p className="mt-2 text-stone-600 dark:text-stone-400">Real reviews from real homes.</p>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="rounded-2xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900"
            >
              <p className="text-stone-700 dark:text-stone-300">&ldquo;{t.quote}&rdquo;</p>
              <footer className="mt-4">
                <cite className="not-italic font-semibold text-stone-900 dark:text-stone-100">{t.author}</cite>
                <p className="text-sm text-stone-500 dark:text-stone-400">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
