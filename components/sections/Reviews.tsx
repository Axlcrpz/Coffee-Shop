import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Stars } from "@/components/site/Stars";
import { ReviewForm } from "@/components/site/ReviewForm";
import type { PublicReview } from "@/lib/reviews";

export function Reviews({
  reviews,
  average,
  count,
}: {
  reviews: PublicReview[];
  average: number;
  count: number;
}) {
  return (
    <section id="reviews" className="bg-cream py-28 sm:py-36">
      <Container>
        <div className="max-w-2xl">
          <Reveal>
            <p className="eyebrow">Kind words</p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tightest text-espresso sm:text-5xl">
              Loved by our neighbors.
            </h2>
          </Reveal>
          {count > 0 && (
            <Reveal delay={0.1}>
              <div className="mt-4 flex items-center gap-3">
                <Stars rating={Math.round(average)} size={18} />
                <span className="text-sm text-espresso/60">
                  {average.toFixed(1)} · {count} review{count === 1 ? "" : "s"}
                </span>
              </div>
            </Reveal>
          )}
        </div>

        {reviews.length > 0 && (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r, i) => (
              <Reveal key={r.id} delay={(i % 3) * 0.08}>
                <article className="h-full rounded-3xl border border-coffee/10 bg-ivory p-7 shadow-soft">
                  <Stars rating={r.rating} />
                  <p className="mt-4 text-sm leading-relaxed text-espresso/80">
                    &ldquo;{r.body}&rdquo;
                  </p>
                  <p className="mt-4 text-sm font-medium text-espresso">— {r.authorName}</p>
                </article>
              </Reveal>
            ))}
          </div>
        )}

        <div className="mt-12 max-w-xl">
          <ReviewForm />
        </div>
      </Container>
    </section>
  );
}
