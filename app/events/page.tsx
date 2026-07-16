import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { getPublishedEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events",
  description: "Workshops, acoustic nights, and gatherings at BREWfromHOME.",
};

export default async function EventsPage() {
  const events = await getPublishedEvents();

  return (
    <main className="ambient-canvas min-h-screen py-16">
      <Container>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
        >
          <ArrowLeft size={16} /> Back home
        </Link>
        <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tightest text-espresso sm:text-5xl">
          What&apos;s on at BREWfromHOME
        </h1>
        <p className="mt-2 max-w-xl text-lg text-espresso/70">
          Workshops, acoustic nights, and little gatherings for the neighborhood.
        </p>

        {events.length === 0 ? (
          <p className="mt-12 rounded-3xl border border-dashed border-coffee/15 p-12 text-center text-espresso/50">
            No upcoming events right now — check back soon.
          </p>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-coffee/10 bg-ivory shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift"
              >
                {ev.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ev.imageUrl} alt={ev.title} className="h-44 w-full bg-cream/50 object-contain" />
                )}
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-medium uppercase tracking-wider text-coffee">
                    {ev.startsAtLabel}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-espresso">{ev.title}</h2>
                  {ev.location && <p className="mt-1 text-xs text-espresso/50">{ev.location}</p>}
                  <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-espresso/70">
                    {ev.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-coffee">
                      Details &amp; RSVP <ArrowRight size={14} />
                    </span>
                    {ev.spotsLeft != null && (
                      <span className="text-xs text-espresso/40">
                        {ev.spotsLeft === 0 ? "Full" : `${ev.spotsLeft} left`}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Container>
    </main>
  );
}
