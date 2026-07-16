import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { Container } from "@/components/ui/Container";
import { ReservationForm } from "@/components/site/ReservationForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reserve a table",
  description: "Book a table at BREWfromHOME.",
};

export default async function ReservePage() {
  const customer = await getCurrentCustomer();

  return (
    <main className="ambient-canvas min-h-screen py-16">
      <Container className="max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
        >
          <ArrowLeft size={16} /> Back home
        </Link>
        <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tightest text-espresso sm:text-5xl">
          Reserve a table
        </h1>
        <p className="mt-2 text-lg text-espresso/70">
          Pick a date and time — we&apos;ll have a warm seat waiting.
        </p>

        <div className="mt-8 rounded-3xl border border-coffee/10 bg-ivory/80 p-6 shadow-soft backdrop-blur-xl sm:p-8">
          {customer ? (
            <ReservationForm initialName={customer.name} initialEmail={customer.email} />
          ) : (
            <div className="py-6 text-center">
              <p className="text-espresso/70">Please sign in to reserve a table.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  href="/account/login?next=/reserve"
                  className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-coffee"
                >
                  Sign in
                </Link>
                <Link
                  href="/account/register?next=/reserve"
                  className="rounded-full border border-coffee/20 px-6 py-2.5 text-sm text-espresso/70 transition-colors hover:bg-cream"
                >
                  Create an account
                </Link>
              </div>
            </div>
          )}
        </div>
      </Container>
    </main>
  );
}
