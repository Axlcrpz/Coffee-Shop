import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { Container } from "@/components/ui/Container";
import { CustomerAuthForm } from "@/components/account/CustomerAuthForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Join the Brew Circle" };

export default async function CustomerRegisterPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  const next = typeof searchParams.next === "string" ? searchParams.next : undefined;
  if (await getCurrentCustomer()) {
    redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");
  }

  return (
    <main className="ambient-canvas grid min-h-screen place-items-center py-16">
      <Container className="max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
        >
          <ArrowLeft size={16} /> Back home
        </Link>
        <div className="mt-6 rounded-3xl border border-coffee/10 bg-ivory/80 p-8 shadow-soft backdrop-blur-xl">
          <p className="text-center font-serif text-2xl font-semibold tracking-tightest text-espresso">
            Join the Brew Circle
          </p>
          <p className="mb-6 text-center text-sm text-espresso/60">
            Earn points on every cup, unlock tiers, and save your favorites.
          </p>
          <CustomerAuthForm mode="register" next={next} />
        </div>
      </Container>
    </main>
  );
}
