import { MapPin, Clock, Phone } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { brand } from "@/lib/brand";

export function Visit({
  phone = brand.contact.phone,
  email = brand.contact.email,
  addressLines = [...brand.location.addressLines],
  mapsUrl = brand.location.mapsUrl,
  hours = brand.hours.map((h) => ({ day: h.day, time: h.time })),
}: {
  phone?: string;
  email?: string;
  addressLines?: string[];
  mapsUrl?: string;
  hours?: { day: string; time: string }[];
}) {
  return (
    <section id="visit" className="py-28 sm:py-36">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-2">
          <div>
            <Reveal>
              <p className="eyebrow">Visit us</p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tightest text-espresso sm:text-5xl">
                Come sit with us a while.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-espresso/70">
                Reserve a table or simply drop by. There&apos;s always a warm
                seat and a fresh pour waiting.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-9 flex flex-wrap gap-4">
                <Button href={mapsUrl} size="lg">
                  Get directions
                </Button>
                <Button href={`tel:${phone}`} variant="outline" size="lg">
                  Call to reserve
                </Button>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <div className="rounded-3xl border border-coffee/10 bg-cream p-8 shadow-soft sm:p-10">
              <dl className="space-y-7">
                <div className="flex gap-4">
                  <MapPin className="mt-0.5 shrink-0 text-coffee" size={20} strokeWidth={1.75} />
                  <div>
                    <dt className="text-sm font-medium text-espresso">Where</dt>
                    <dd className="mt-1 text-sm text-espresso/70">
                      {addressLines.join(", ")}
                    </dd>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Clock className="mt-0.5 shrink-0 text-coffee" size={20} strokeWidth={1.75} />
                  <div>
                    <dt className="text-sm font-medium text-espresso">Hours</dt>
                    <dd className="mt-1 space-y-1 text-sm text-espresso/70">
                      {hours.map((h) => (
                        <div key={h.day} className="flex justify-between gap-6">
                          <span>{h.day}</span>
                          <span className="tabular-nums">{h.time}</span>
                        </div>
                      ))}
                    </dd>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Phone className="mt-0.5 shrink-0 text-coffee" size={20} strokeWidth={1.75} />
                  <div>
                    <dt className="text-sm font-medium text-espresso">Reach us</dt>
                    <dd className="mt-1 text-sm text-espresso/70">
                      <a href={`tel:${phone}`} className="hover:text-espresso">
                        {phone}
                      </a>
                      <span className="px-2 text-espresso/30">·</span>
                      <a href={`mailto:${email}`} className="hover:text-espresso">
                        {email}
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
