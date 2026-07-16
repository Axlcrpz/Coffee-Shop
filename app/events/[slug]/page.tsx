import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { getEventBySlug } from "@/lib/events";
import { RsvpForm } from "@/components/site/RsvpForm";

export const dynamic = "force-dynamic";

export default async function EventDetail({ params }: { params: { slug: string } }) {
  const ev = await getEventBySlug(params.slug);
  if (!ev) notFound();

  const full = ev.spotsLeft === 0;

  return (
    <main className="ambient-canvas min-h-screen py-16">
      <Container className="max-w-3xl">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
        >
          <ArrowLeft size={16} /> All events
        </Link>

        {ev.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ev.imageUrl}
            alt={ev.title}
            className="mt-6 h-64 w-full rounded-3xl bg-cream/50 object-contain"
          />
        )}

        <p className="mt-6 text-sm font-medium uppercase tracking-wider text-coffee">
          {ev.startsAtLabel}
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tightest text-espresso">
          {ev.title}
        </h1>

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-espresso/60">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={15} /> {ev.startsAtLabel}
          </span>
          {ev.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} /> {ev.location}
            </span>
          )}
          {ev.spotsLeft != null && (
            <span className="inline-flex items-center gap-1.5">
              <Users size={15} /> {ev.spotsLeft === 0 ? "Fully booked" : `${ev.spotsLeft} spots left`}
            </span>
          )}
        </div>

        <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-espresso/80">
          {ev.description}
        </p>

        <div className="mt-10">
          {full ? (
            <div className="rounded-2xl border border-coffee/10 bg-cream p-6 text-center text-espresso/70">
              This event is fully booked. Reach out — we may have a waitlist.
            </div>
          ) : (
            <RsvpForm eventId={ev.id} />
          )}
        </div>
      </Container>
    </main>
  );
}
