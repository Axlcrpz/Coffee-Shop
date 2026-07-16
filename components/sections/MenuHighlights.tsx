import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { brand } from "@/lib/brand";
import { getFeaturedProducts } from "@/lib/products";

export async function MenuHighlights() {
  const items = await getFeaturedProducts();

  return (
    <section id="menu" className="bg-cream py-28 sm:py-36">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <Reveal>
              <p className="eyebrow">The menu</p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tightest text-espresso sm:text-5xl">
                A small menu, brewed with intention.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <Button href="/order" variant="outline">
              Order ahead
            </Button>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <Reveal key={item.id} delay={(i % 3) * 0.08}>
              <article className="group flex h-full flex-col rounded-3xl border border-coffee/10 bg-ivory p-7 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-semibold text-espresso">
                    {item.name}
                  </h3>
                  {item.badge && (
                    <span className="shrink-0 rounded-full bg-gold/30 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-coffee">
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-espresso/70">
                  {item.blurb}
                </p>
                <div className="mt-6 flex items-center justify-between border-t border-coffee/10 pt-4">
                  <span className="font-serif text-lg text-espresso">
                    {brand.currency}
                    {item.price}
                  </span>
                  <span className="text-xs uppercase tracking-wider text-espresso/40">
                    {item.category}
                  </span>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
