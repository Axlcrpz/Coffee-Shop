import { notFound } from "next/navigation";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { getReservationByRef } from "@/lib/reservations";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  SEATED: "Seated",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default async function ReservationConfirmation({
  params,
}: {
  params: { reference: string };
}) {
  const r = await getReservationByRef(params.reference);
  if (!r) notFound();

  const when = new Date(r.date).toLocaleString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <main className="ambient-canvas min-h-screen py-16">
      <Container className="max-w-xl">
        <div className="text-center">
          <CalendarCheck className="mx-auto text-coffee" size={48} strokeWidth={1.5} />
          <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tightest text-espresso">
            You&apos;re booked, {r.customerName.split(" ")[0]}!
          </h1>
          <p className="mt-2 text-espresso/70">We&apos;ve saved your table — see you soon.</p>
        </div>

        <div className="mt-8 rounded-3xl border border-coffee/10 bg-cream p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-coffee/10 pb-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-espresso/40">Reference</p>
              <p className="font-serif text-xl text-espresso">{r.reference}</p>
            </div>
            <span className="rounded-full bg-gold/30 px-3 py-1 text-xs font-medium uppercase tracking-wider text-coffee">
              {statusLabel[r.status] ?? r.status}
            </span>
          </div>

          <dl className="space-y-3 py-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-espresso/50">When</dt>
              <dd className="text-right font-medium text-espresso">{when}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-espresso/50">Party</dt>
              <dd className="text-espresso">
                {r.partySize} {r.partySize === 1 ? "guest" : "guests"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-espresso/50">Name</dt>
              <dd className="text-espresso">{r.customerName}</dd>
            </div>
          </dl>

          {r.notes && (
            <p className="rounded-xl bg-ivory px-4 py-3 text-sm text-espresso/70">
              <span className="font-medium text-espresso">Notes:</span> {r.notes}
            </p>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="text-sm text-coffee underline-offset-4 hover:underline">
            Back to home
          </Link>
        </div>
      </Container>
    </main>
  );
}
