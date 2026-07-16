import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireCustomer } from "@/lib/customer-auth";
import { logoutCustomer } from "@/app/account/actions";
import { prisma } from "@/lib/prisma";
import { tierFor } from "@/lib/loyalty";
import { brand } from "@/lib/brand";
import { Container } from "@/components/ui/Container";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const customer = await requireCustomer();
  const tier = tierFor(customer.lifetimePoints);
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { items: true },
  });

  return (
    <main className="ambient-canvas min-h-screen py-16">
      <Container className="max-w-2xl">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
          >
            <ArrowLeft size={16} /> Back home
          </Link>
          <form action={logoutCustomer}>
            <button className="text-sm text-espresso/60 transition-colors hover:text-espresso">
              Sign out
            </button>
          </form>
        </div>

        <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tightest text-espresso">
          Hi, {customer.name.split(" ")[0]}.
        </h1>

        <div className="mt-6 rounded-3xl bg-espresso p-7 text-ivory">
          <p className="text-xs font-medium uppercase tracking-widestplus text-gold">
            Brew Circle · {tier.name}
          </p>
          <p className="mt-2 font-serif text-4xl">
            {customer.points} <span className="text-lg text-ivory/60">points</span>
          </p>
          {tier.next ? (
            <>
              <div className="mt-4 h-2 rounded-full bg-ivory/15">
                <div className="h-2 rounded-full bg-gold" style={{ width: `${tier.progress}%` }} />
              </div>
              <p className="mt-2 text-sm text-ivory/70">
                {tier.toNext} points to {tier.next.name}
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm text-ivory/70">You&apos;ve reached our top tier — thank you!</p>
          )}
          <p className="mt-3 text-xs text-ivory/50">Earn 1 point for every {brand.currency}10 you spend.</p>
        </div>

        <h2 className="mt-10 font-serif text-2xl font-semibold tracking-tightest text-espresso">
          Order history
        </h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-espresso/60">
            No orders yet.{" "}
            <Link href="/order" className="text-coffee underline-offset-4 hover:underline">
              Start one →
            </Link>
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((o) => (
              <Link
                key={o.id}
                href={`/order/${o.orderNumber}`}
                className="block rounded-2xl border border-coffee/10 bg-ivory p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-espresso">{o.orderNumber}</span>
                  <span className="font-serif text-espresso">
                    {brand.currency}
                    {Number(o.total)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-espresso/50">
                  {o.createdAt.toLocaleString()} · {o.status} · {o.items.length} item
                  {o.items.length === 1 ? "" : "s"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </Container>
    </main>
  );
}
