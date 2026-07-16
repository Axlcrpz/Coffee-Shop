import { Coffee, Home, Heart } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";

const pillars = [
  {
    icon: Coffee,
    title: "Brewed slow",
    body: "Single-origin beans, pulled to order. No rush, no shortcuts — just a cup worth sitting down for.",
  },
  {
    icon: Home,
    title: "A corner that feels like home",
    body: "Warm light, soft seating, and quiet music. The kind of place you linger longer than you planned.",
  },
  {
    icon: Heart,
    title: "Made for our neighbors",
    body: "We learn your name and your order. BREWfromHOME is small on purpose — so it can feel personal.",
  },
];

export function Experience({
  heading = "The feeling of home, in every cup.",
  body = "BREWfromHOME began as a simple idea — a place that feels less like a café and more like walking into a friend's living room. Step inside and the world slows down a little.",
}: {
  heading?: string;
  body?: string;
}) {
  return (
    <section id="story" className="py-28 sm:py-36">
      <Container>
        <div className="max-w-2xl">
          <Reveal>
            <p className="eyebrow">Our story</p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tightest text-espresso sm:text-5xl">
              {heading}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 text-lg leading-relaxed text-espresso/70">{body}</p>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {pillars.map((pillar, i) => (
            <Reveal key={pillar.title} delay={i * 0.1}>
              <article className="group h-full rounded-3xl border border-coffee/10 bg-cream/60 p-8 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ivory text-coffee shadow-soft transition-colors group-hover:bg-espresso group-hover:text-ivory">
                  <pillar.icon size={22} strokeWidth={1.75} />
                </span>
                <h3 className="mt-6 text-xl font-semibold text-espresso">{pillar.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-espresso/70">{pillar.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
