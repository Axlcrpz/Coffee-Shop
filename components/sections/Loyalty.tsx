import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";

const steps = [
  {
    step: "01",
    title: "Sip",
    body: "Every drink you order earns beans — automatically, the moment you check in.",
  },
  {
    step: "02",
    title: "Earn",
    body: "Climb from Bean to Roast to Reserve. Each tier unlocks warmer perks.",
  },
  {
    step: "03",
    title: "Redeem",
    body: "Trade beans for free pours, birthday treats, and members-only blends.",
  },
];

export function Loyalty() {
  return (
    <section id="rewards" className="bg-espresso py-28 text-ivory sm:py-36">
      <Container>
        <div className="max-w-2xl">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-widestplus text-gold">
              Rewards
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tightest sm:text-5xl">
              Join the Brew Circle.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 text-lg leading-relaxed text-ivory/70">
              Our loyalty club turns regulars into family. Earn with every cup,
              unlock tiers, and enjoy little moments that are just for you.
            </p>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-ivory/10 bg-ivory/10 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.step} delay={i * 0.1}>
              <div className="h-full bg-espresso p-8">
                <span className="font-serif text-5xl text-gold/80">{s.step}</span>
                <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/70">
                  {s.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-12">
            <Button href="#visit" size="lg" className="bg-gold text-espresso hover:bg-stone">
              Start earning
            </Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
